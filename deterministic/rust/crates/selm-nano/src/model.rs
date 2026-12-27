use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize, Clone, Debug)]
pub struct Config {
    #[serde(rename = "vocabSize")]
    pub vocab_size: usize,
    pub context: usize,
    #[serde(rename = "embDim")]
    pub emb_dim: usize,
    #[serde(rename = "hiddenDim")]
    pub hidden_dim: usize,
}

#[derive(Deserialize)]
struct Weights {
    #[serde(rename = "E")]
    e: Vec<Vec<f64>>,
    #[serde(rename = "W1")]
    w1: Vec<Vec<f64>>,
    #[serde(rename = "b1")]
    b1: Vec<f64>,
    #[serde(rename = "W2")]
    w2: Vec<Vec<f64>>,
    #[serde(rename = "b2")]
    b2: Vec<f64>,
}

#[derive(Deserialize)]
struct RawModel {
    format: String,
    config: Config,
    vocab: Vec<String>,
    weights: Weights,
}

pub struct NanoModel {
    pub config: Config,
    pub vocab: Vec<String>,
    pub stoi: HashMap<String, usize>,
    pub e: Vec<Vec<f64>>,
    pub w1: Vec<Vec<f64>>,
    pub b1: Vec<f64>,
    pub w2: Vec<Vec<f64>>,
    pub b2: Vec<f64>,
}

impl NanoModel {
    pub fn from_json(json: &str) -> Result<Self, String> {
        let raw: RawModel = serde_json::from_str(json).map_err(|e| format!("model parse: {}", e))?;
        if raw.format != "selm-nano-1" { return Err(format!("unsupported model format: {}", raw.format)); }
        let mut stoi = HashMap::new();
        for (i, c) in raw.vocab.iter().enumerate() { stoi.insert(c.clone(), i); }
        Ok(NanoModel {
            config: raw.config, vocab: raw.vocab, stoi,
            e: raw.weights.e, w1: raw.weights.w1, b1: raw.weights.b1, w2: raw.weights.w2, b2: raw.weights.b2,
        })
    }
    pub fn param_count(&self) -> usize {
        let c = &self.config;
        c.vocab_size * c.emb_dim + c.context * c.emb_dim * c.hidden_dim + c.hidden_dim + c.hidden_dim * c.vocab_size + c.vocab_size
    }
    pub fn encode(&self, text: &str) -> Vec<usize> {
        text.chars().map(|c| *self.stoi.get(&c.to_string()).unwrap_or(&1)).collect()
    }
    pub fn decode(&self, ids: &[usize]) -> String {
        ids.iter().map(|&i| if i == 0 { "" } else { self.vocab.get(i).map(|s| s.as_str()).unwrap_or("") }).collect()
    }
    pub fn forward(&self, context_ids: &[usize]) -> Vec<f64> {
        let c = &self.config;
        let mut x = vec![0.0; c.context * c.emb_dim];
        for t in 0..c.context {
            let id = context_ids.get(t).copied().unwrap_or(0);
            let e = self.e.get(id).unwrap_or(&self.e[0]);
            for j in 0..c.emb_dim { x[t * c.emb_dim + j] = e[j]; }
        }
        let mut h = vec![0.0; c.hidden_dim];
        for j in 0..c.hidden_dim {
            let mut s = self.b1[j];
            for i in 0..x.len() { s += x[i] * self.w1[i][j]; }
            h[j] = s.tanh();
        }
        let mut logits = vec![0.0; c.vocab_size];
        for k in 0..c.vocab_size {
            let mut s = self.b2[k];
            for j in 0..c.hidden_dim { s += h[j] * self.w2[j][k]; }
            logits[k] = s;
        }
        logits
    }
}
