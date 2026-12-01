//! Inkspire updating itself (docs/release.md, "Updates"): Tauri's updater reads `latest.json` from the newest GitHub
//! release, downloads the installer for this system and checks its signature against the public key in
//! tauri.conf.json, so only builds made by the release workflow are installed. One state for all of Inkspire' windows;
//! each window hears every change as an `update-state` event.
//!
//! Only some installs update themselves: the Windows setup, the macOS app and an AppImage. A .deb is updated by the
//! system's package manager and a Flatpak by its software centre, so there Inkspire only says a newer version exists.

use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Runtime};
use tauri_plugin_updater::{Update, UpdaterExt};

pub const RELEASES_URL: &str = "https://github.com/Shani2480/Inkspire/releases/latest";

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct UpdateState {
    /// idle, checking, none, available, downloading, ready, installing, error
    pub phase: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub size: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub received: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub checked_at: Option<u64>,
}

#[derive(Default)]
struct Inner {
    state: UpdateState,
    update: Option<Update>,
    /// The downloaded installer, checked; installed by Restart now or when Inkspire quits.
    bytes: Option<Vec<u8>>,
}

#[derive(Default)]
pub struct Updates(Mutex<Inner>);

/// How this copy was installed (see the module comment).
pub fn install_kind() -> &'static str {
    if cfg!(debug_assertions) {
        return "dev";
    }
    if cfg!(target_os = "windows") {
        return "windows";
    }
    if cfg!(target_os = "macos") {
        return "macos";
    }
    linux_kind(
        std::env::var_os("FLATPAK_ID").is_some() || std::path::Path::new("/.flatpak-info").exists(),
        std::env::var_os("APPIMAGE").is_some(),
        std::env::current_exe().ok().as_deref(),
    )
}

fn linux_kind(flatpak: bool, appimage: bool, exe: Option<&std::path::Path>) -> &'static str {
    if flatpak {
        "flatpak"
    } else if appimage {
        "appimage"
    } else if exe.is_some_and(|path| path.starts_with("/usr")) {
        "deb"
    } else {
        "dev"
    }
}

/// Whether Inkspire replaces itself here.
pub fn self_updates(kind: &str) -> bool {
    matches!(kind, "windows" | "macos" | "appimage")
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    install: &'static str,
    self_updates: bool,
    releases_url: &'static str,
}

#[tauri::command]
pub fn update_info() -> UpdateInfo {
    let install = install_kind();
    UpdateInfo {
        install,
        self_updates: self_updates(install),
        releases_url: RELEASES_URL,
    }
}

#[tauri::command]
pub fn update_state(updates: tauri::State<'_, Updates>) -> UpdateState {
    updates.0.lock().unwrap().state.clone()
}

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn set<R: Runtime>(app: &AppHandle<R>, change: impl FnOnce(&mut UpdateState)) -> UpdateState {
    let updates = app.state::<Updates>();
    let state = {
        let mut inner = updates.0.lock().unwrap();
        change(&mut inner.state);
        inner.state.clone()
    };
    let _ = app.emit("update-state", &state);
    state
}

fn failed<R: Runtime>(app: &AppHandle<R>, error: String) -> UpdateState {
    set(app, |s| {
        s.phase = "error";
        s.error = Some(error);
        s.received = None;
    })
}

/// Looks for a newer version; with `download`, fetches it as soon as one is found (where Inkspire installs it itself).
#[tauri::command]
pub async fn update_check<R: Runtime>(
    app: AppHandle<R>,
    download: bool,
) -> Result<UpdateState, String> {
    {
        let inner = app.state::<Updates>();
        let inner = inner.0.lock().unwrap();
        // Already busy, or already downloaded: nothing new to ask.
        if matches!(
            inner.state.phase,
            "checking" | "downloading" | "ready" | "installing"
        ) {
            return Ok(inner.state.clone());
        }
    }
    set(&app, |s| {
        s.phase = "checking";
        s.error = None;
    });
    let found = match app
        .updater_builder()
        .timeout(std::time::Duration::from_secs(30))
        .build()
    {
        Ok(updater) => updater.check().await.map_err(|e| e.to_string()),
        Err(e) => Err(e.to_string()),
    };
    let update = match found {
        Ok(update) => update,
        // GitHub didn't send a latest.json (in practice a 404: the newest release came before the updater, or is
        // still being built): nothing newer to get; the next check is in 12 hours.
        Err(error) if not_published(&error) => None,
        Err(error) => return Ok(failed(&app, friendly(&error))),
    };
    let Some(update) = update else {
        app.state::<Updates>().0.lock().unwrap().update = None;
        return Ok(set(&app, |s| {
            *s = UpdateState {
                phase: "none",
                checked_at: Some(now_ms()),
                ..Default::default()
            };
        }));
    };
    let state = {
        let version = update.version.clone();
        let notes = update.body.clone();
        app.state::<Updates>().0.lock().unwrap().update = Some(update);
        set(&app, |s| {
            *s = UpdateState {
                phase: "available",
                version: Some(version),
                notes,
                checked_at: Some(now_ms()),
                ..Default::default()
            };
        })
    };
    if download && self_updates(install_kind()) {
        update_download(app.clone()).await?;
        return Ok(app.state::<Updates>().0.lock().unwrap().state.clone());
    }
    Ok(state)
}

/// Downloads the update found by the last check and checks its signature; `update-state` reports the progress.
#[tauri::command]
pub async fn update_download<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    let update = {
        let inner = app.state::<Updates>();
        let inner = inner.0.lock().unwrap();
        if inner.state.phase != "available" && inner.state.phase != "error" {
            return Ok(());
        }
        inner.update.clone()
    };
    let Some(update) = update else {
        return Err("Look for updates first.".into());
    };
    if !self_updates(install_kind()) {
        return Err("This copy of Inkspire is updated by the system.".into());
    }
    set(&app, |s| {
        s.phase = "downloading";
        s.version = Some(update.version.clone());
        s.received = Some(0);
        s.error = None;
    });
    let progress = app.clone();
    let mut received = 0u64;
    let mut last = std::time::Instant::now();
    let result = update
        .download(
            move |chunk, total| {
                received += chunk as u64;
                // A few events a second is enough for a progress bar.
                if last.elapsed().as_millis() >= 200 {
                    last = std::time::Instant::now();
                    set(&progress, |s| {
                        s.received = Some(received);
                        s.size = total;
                    });
                }
            },
            || {},
        )
        .await;
    match result {
        Ok(bytes) => {
            let size = bytes.len() as u64;
            app.state::<Updates>().0.lock().unwrap().bytes = Some(bytes);
            set(&app, |s| {
                s.phase = "ready";
                s.size = Some(size);
                s.received = Some(size);
            });
            Ok(())
        }
        Err(error) => {
            failed(&app, friendly(&error.to_string()));
            Ok(())
        }
    }
}

/// Installs the downloaded update and starts the new version. The windows have already asked about unsaved work.
/// Windows: the setup closes Inkspire, updates it and starts it again by itself.
#[tauri::command]
pub async fn update_install<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    let (update, bytes) = {
        let inner = app.state::<Updates>();
        let mut inner = inner.0.lock().unwrap();
        (inner.update.clone(), inner.bytes.take())
    };
    let (Some(update), Some(bytes)) = (update, bytes) else {
        return Err("Download the update first.".into());
    };
    set(&app, |s| s.phase = "installing");
    if let Err(error) = update.install(bytes) {
        failed(&app, format!("The update couldn't be installed: {error}"));
        return Err(error.to_string());
    }
    app.restart();
}

/// Inkspire is quitting with an update downloaded: put it in place, so the next start is the new version. Only where
/// that is a quick file swap (the AppImage, the macOS app); the Windows setup waits for Restart now.
pub fn install_on_exit<R: Runtime>(app: &AppHandle<R>) {
    let kind = install_kind();
    if kind != "appimage" && kind != "macos" {
        return;
    }
    let Some(updates) = app.try_state::<Updates>() else {
        return;
    };
    let (update, bytes) = {
        let mut inner = updates.0.lock().unwrap();
        (inner.update.clone(), inner.bytes.take())
    };
    if let (Some(update), Some(bytes)) = (update, bytes) {
        let _ = update.install(bytes);
    }
}

/// The updater's answer when GitHub has no `latest.json` for the newest release (a 404).
fn not_published(error: &str) -> bool {
    error.to_ascii_lowercase().contains("valid release json")
}

/// The updater's errors, in words for the Account page.
fn friendly(error: &str) -> String {
    let lower = error.to_ascii_lowercase();
    if lower.contains("signature") {
        "The update's signature didn't match, so it wasn't installed.".into()
    } else if lower.contains("dns")
        || lower.contains("connect")
        || lower.contains("timed out")
        || lower.contains("network")
    {
        "Inkspire couldn't reach GitHub to look for updates. Check the internet connection.".into()
    } else {
        format!("Looking for updates didn't work: {error}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::Path;

    #[test]
    fn who_updates_a_linux_copy() {
        assert_eq!(
            linux_kind(true, false, Some(Path::new("/app/bin/inkspire"))),
            "flatpak"
        );
        assert_eq!(
            linux_kind(
                false,
                true,
                Some(Path::new("/tmp/.mount_Inkspire/usr/bin/inkspire"))
            ),
            "appimage"
        );
        assert_eq!(
            linux_kind(false, false, Some(Path::new("/usr/bin/inkspire"))),
            "deb"
        );
        assert_eq!(
            linux_kind(
                false,
                false,
                Some(Path::new("/home/alex/src/inkspire/target/release/inkspire"))
            ),
            "dev"
        );
        assert!(self_updates("appimage") && self_updates("windows") && self_updates("macos"));
        assert!(!self_updates("deb") && !self_updates("flatpak") && !self_updates("dev"));
    }

    #[test]
    fn errors_in_words() {
        assert!(friendly("error sending request: dns error").contains("couldn't reach GitHub"));
        assert!(friendly("InvalidSignature").contains("signature"));
        assert!(not_published(
            "Could not fetch a valid release JSON from the remote"
        ));
        assert!(!not_published("error sending request: dns error"));
    }
}
