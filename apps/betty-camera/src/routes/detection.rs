use axum::extract::State;
use axum::http::HeaderMap;
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Serialize;
use std::sync::atomic::Ordering;
use tracing::info;

use crate::http::auth::check_auth;
use crate::state::CameraState;

#[derive(Serialize)]
pub struct DetectionStatus {
    enabled: bool,
}

fn status(state: &CameraState) -> DetectionStatus {
    DetectionStatus {
        enabled: state.detection_enabled.load(Ordering::Relaxed),
    }
}

pub async fn get_status(
    State(state): State<CameraState>,
    headers: HeaderMap,
) -> Response {
    if let Err(resp) = check_auth(&headers).await {
        return resp;
    }

    Json(status(&state)).into_response()
}

pub async fn enable(
    State(state): State<CameraState>,
    headers: HeaderMap,
) -> Response {
    if let Err(resp) = check_auth(&headers).await {
        return resp;
    }

    state.detection_enabled.store(true, Ordering::Relaxed);
    info!("AI detection enabled");
    Json(status(&state)).into_response()
}

pub async fn disable(
    State(state): State<CameraState>,
    headers: HeaderMap,
) -> Response {
    if let Err(resp) = check_auth(&headers).await {
        return resp;
    }

    state.detection_enabled.store(false, Ordering::Relaxed);
    info!("AI detection disabled");
    Json(status(&state)).into_response()
}
