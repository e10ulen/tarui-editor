// src-tauri/src/main.rs
#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;
use std::path::{Path, PathBuf};
use std::fs;
use walkdir::WalkDir;
use serde::{Deserialize, Serialize};
use pulldown_cmark::{html, Parser, Options};
use serde_json::{self, Value};

#[derive(Serialize, Deserialize, Clone, Default)]
struct Config {
    font_family: String,
    font_size: u32,
    line_height: f32,
    letter_spacing: String,
    preview_vertical: bool,
    cursor_follow: bool,
    background_color: String,
    text_color: String,
    margin: String,
}

#[derive(Serialize)]
struct FileNode {
    name: String,
    path: String,
    is_dir: bool,
    children: Vec<FileNode>,
}

/// プロジェクトフォルダを選択してパスを返します
#[tauri::command]
async fn open_project(app: tauri::AppHandle) -> Result<String, String> {
    let folder_opt = app.dialog()
        .file()
        .set_title("プロジェクトフォルダを選択してください")
        .blocking_pick_folder();

    let folder_path = match folder_opt {
        Some(file_path) => match file_path.as_path() {
            Some(p) => p.to_path_buf(),
            None => return Err("選択されたパスが有効なファイルシステムパスではありません".to_string()),
        },
        None => return Err("フォルダ選択がキャンセルされました".to_string()),
    };

    if !folder_path.exists() || !folder_path.is_dir() {
        return Err("無効なフォルダが選択されました".to_string());
    }

    let path_str = folder_path.to_string_lossy().to_string();
    app.emit("project-opened", &path_str).map_err(|e| e.to_string())?;

    Ok(path_str)
}

/// プロジェクト内のファイルツリーを取得（再帰的）
#[tauri::command]
fn get_project_files(project_dir: String) -> Result<Vec<FileNode>, String> {
    let mut nodes = Vec::new();
    let root_path = Path::new(&project_dir);

    fn build_tree(dir: &Path, nodes: &mut Vec<FileNode>) -> Result<(), String> {
        for entry in WalkDir::new(dir).min_depth(1).max_depth(1) {
            let entry = entry.map_err(|e| e.to_string())?;
            let mut node = FileNode {
                name: entry.file_name().to_string_lossy().to_string(),
                path: entry.path().to_str().unwrap_or("").to_string(),
                is_dir: entry.file_type().is_dir(),
                children: if entry.file_type().is_dir() { vec![] } else { vec![] },
            };
            if node.is_dir {
                build_tree(entry.path(), &mut node.children)?;
            }
            nodes.push(node);
        }
        Ok(())
    }

    build_tree(root_path, &mut nodes)?;
    Ok(nodes)
}

/// Markdownファイルを読み込み
#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

/// MarkdownをHTMLに変換（簡易画像パス対応）
#[tauri::command]
fn render_markdown(content: String, project_dir: String) -> Result<String, String> {
    let mut options = Options::all();
    let parser = Parser::new_ext(&content, options);

    let mut html = String::new();
    html::push_html(&mut html, parser);

    // assets/ 相対パスを tauri://localhost/assets/... に変換
    html = html.replace(
        "src=\"assets/",
        &format!("src=\"tauri://localhost/assets/{}/", project_dir.replace('\\', "/")),
    );

    Ok(html)
}

fn main() {
let mut options = Options::empty();
options.insert(Options::ENABLE_STRIKETHROUGH);
options.insert(Options::ENABLE_TABLES);    // 必要なら
// 他の重いオプション（footnotesなど）はオフ
// 必要なければこれ以上追加しない
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            open_project,
            get_project_files,
            read_file,
            render_markdown
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}