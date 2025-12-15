#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::Path;
use image::{ImageBuffer, Rgba};
use tauri::Manager;

#[tauri::command]
async fn capture_screenshot(path: String) -> Result<(), String> {
  let p = Path::new(&path);
  if let Some(parent) = p.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  // Placeholder screenshot: solid image with timestamp text (keeps privacy predictable)
  let mut img: ImageBuffer<Rgba<u8>, Vec<u8>> = ImageBuffer::from_pixel(800, 600, Rgba([240, 244, 255, 255]));
  // We won't render text; the file name captures the timestamp.
  img.save(p).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
async fn copy_evidence_file(from: String, to: String) -> Result<(), String> {
  let target = Path::new(&to);
  if let Some(parent) = target.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  fs::copy(from, target).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
async fn generate_pdf(content: String, path: String) -> Result<(), String> {
  use printpdf::*;
  let (doc, page1, layer1) = PdfDocument::new("Nexus Report", Mm(210.0), Mm(297.0), "Layer 1");
  let current_layer = doc.get_page(page1).get_layer(layer1);
  let font = doc.add_builtin_font(BuiltinFont::Helvetica).map_err(|e| e.to_string())?;

  let mut y = 280.0;
  for line in content.lines() {
    if y < 10.0 {
      break;
    }
    current_layer.begin_text_section();
    current_layer.set_font(&font, 12.0);
    current_layer.set_text_cursor(Mm(10.0), Mm(y));
    current_layer.write_text(line, &font);
    current_layer.end_text_section();
    y -= 6.0;
  }

  let mut buffer = Vec::new();
  doc.save(&mut buffer).map_err(|e| e.to_string())?;
  let p = Path::new(&path);
  if let Some(parent) = p.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  fs::write(p, buffer).map_err(|e| e.to_string())?;
  Ok(())
}

#[tauri::command]
async fn write_text_file(path: String, content: String) -> Result<(), String> {
  let p = Path::new(&path);
  if let Some(parent) = p.parent() {
    fs::create_dir_all(parent).map_err(|e| e.to_string())?;
  }
  fs::write(p, content).map_err(|e| e.to_string())
}

#[tokio::main]
async fn main() {
  tauri::Builder::default()
    .plugin(tauri_plugin_sql::Builder::new().add("sqlite:nexus.sqlite").build())
    .invoke_handler(tauri::generate_handler![
      capture_screenshot,
      copy_evidence_file,
      generate_pdf,
      write_text_file
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
