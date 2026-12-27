use selm_nano::{generate_dsl, generate_grammar_line, validate_dsl_line, GenerateOptions, NanoModel, COMMAND_NAMES};
use selm_core::dsl::compile_dsl;
use selm_core::verify::verify_design;
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::path::PathBuf;

fn model_path() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../models/selm-nano.json")
}

fn load_model() -> NanoModel {
    let json = std::fs::read_to_string(model_path()).expect("model json");
    NanoModel::from_json(&json).expect("parse model")
}

fn sha256_hex(text: &str) -> String {
    let mut h = Sha256::new();
    h.update(text.as_bytes());
    format!("{:x}", h.finalize())
}

#[test]
fn model_metadata_matches_js() {
    let model = load_model();
    assert_eq!(model.config.vocab_size, 67);
    assert_eq!(model.config.context, 24);
    assert_eq!(model.config.emb_dim, 32);
    assert_eq!(model.config.hidden_dim, 128);
    assert_eq!(model.vocab.len(), 67);
    assert_eq!(model.param_count(), 109219);
    assert_eq!(COMMAND_NAMES.len(), 18);
}

#[test]
fn raw_grammar_masked_generation_matches_js() {
    let model = load_model();
    let mut non_null = 0usize;
    let mut valid = 0usize;
    let mut lines: Vec<String> = Vec::new();
    for cmd in COMMAND_NAMES {
        for seed in 1..=4u32 {
            let s = seed * 131 + cmd.len() as u32;
            if let Some(line) = generate_grammar_line(&model, Some(cmd), 0.8, s, 160) {
                non_null += 1;
                if validate_dsl_line(&line).is_ok() {
                    valid += 1;
                    lines.push(line);
                }
            }
        }
    }
    let unique: HashSet<&String> = lines.iter().collect();
    assert_eq!(non_null, 58, "non-null grammar lines");
    assert_eq!(valid, 58, "valid grammar lines");
    assert_eq!(unique.len(), 49, "unique grammar lines");
    assert_eq!(sha256_hex(&lines.join("\n")), "2b87f6efdac9ca02c117a0b003413b32c108a96b2141b8372be2be1edf112714");
}

#[test]
fn generate_dsl_matches_js() {
    let model = load_model();
    let opts = GenerateOptions { lines: 30, seed: 1, temperature: 0.8, ..Default::default() };
    let gen = generate_dsl(&model, &opts);
    assert_eq!(gen.lines.len(), 30);
    assert_eq!(gen.valid_rate, 1.0);
    assert_eq!(gen.nano_rate, 1.0);
    let fallback = gen.lines.iter().filter(|l| l.source != "nano").count();
    assert_eq!(fallback, 0);
    let unique: HashSet<&String> = gen.lines.iter().map(|l| &l.text).collect();
    assert_eq!(unique.len(), 27);
    let cmds: HashSet<&str> = gen.lines.iter().map(|l| l.text.split(' ').next().unwrap_or("")).collect();
    assert_eq!(cmds.len(), 12);
    let joined = gen.lines.iter().map(|l| l.text.as_str()).collect::<Vec<_>>().join("\n");
    assert_eq!(sha256_hex(&joined), "b4ef1b8037fbec9a5dc3481305d37b0fd4c530142ecee3fa47fb8738657e5fd7");
    let compiled = compile_dsl(&gen.text, "nano");
    assert_eq!(compiled.errors.len(), 0, "compile errors: {:?}", compiled.errors);
    let report = verify_design(&compiled.design);
    assert_eq!(report.errors.len(), 0, "verify errors: {:?}", report.errors);
    assert_eq!(report.warnings.len(), 1);
    assert_eq!(compiled.design.elements.len(), 27);
}
