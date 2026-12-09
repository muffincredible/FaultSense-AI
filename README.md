<div align="center">
  <img width="200" height="200" alt="FaultSense AI Logo" src="https://github.com/user-attachments/assets/5f52efb1-5d4e-42b2-9d92-355d3dff5eb3" />
  <h1>FaultSense AI</h1>
  <p><strong>An IoT-Based Predictive Maintenance Platform with Explainable AI and Local Multi-Agent Analysis</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/LightGBM-SHAP-orange" alt="LightGBM & SHAP" />
    <img src="https://img.shields.io/badge/CrewAI-Ollama%20(Llama%203.1)-black" alt="CrewAI & Ollama" />
  </p>

  <p>
    <strong>COM473 – Internet of Things & Industry 4.0</strong> • İstanbul Aydın University<br/>
    <strong>Team:</strong> Mustafa Emir Karakaya (Lead) • Aslı Akın • Bilge Güler • Emre Aldemir
  </p>
  
</div>



---

## Live Demo Video

> **Watch the full walkthrough (Edge Digital Twin, Live Telemetry, LightGBM + SHAP, and Local CrewAI Agents):**  
> [Watch Demo Video on YouTube](https://youtu.be/HFGKFaVR3GA)

---

## Overview

Unplanned machine downtime is one of the costliest operational bottlenecks in manufacturing. Warning signs are usually present in machine telemetry long before a breakdown occurs, yet turning raw sensor streams into reliable, trustworthy maintenance actions remains challenging due to rare failure events, black-box model scores, and strict factory data-privacy requirements.

**FaultSense AI** is an end-to-end predictive maintenance web platform that:
1. **Simulates & Ingests Telemetry:** Collects air temperature, process temperature, rotational speed, torque, and tool wear via an interactive **Edge Digital Twin (`CNC-04`)** live stream, manual operator input, or batch CSV logs.
2. **Predicts Failures on Imbalanced Data:** Runs a tuned **LightGBM** classifier on 9 engineered features with a **0.80** decision threshold.
3. **Explains Root Causes:** Combines physical threshold rules with **SHAP (`TreeExplainer`)** to identify the failure mode and rank the top contributing sensors.
4. **Generates On-Premise Action Plans:** Uses two **CrewAI** agents powered locally by **Ollama (`Llama 3.1`)** to produce step-by-step maintenance instructions—ensuring sensitive industrial data never leaves the local network.
5. **Optimizes Latency via Conditional Routing:** Healthy readings (`p < 0.80`) bypass SHAP and the LLM agents completely, returning an instant *"No Failure"* response.

---

## Industrial Motivation & Literature Validation

Traditional reactive (run-to-failure) and preventive (calendar-based) maintenance either lead to costly unexpected halts or replace healthy components prematurely. The design of **FaultSense AI** directly addresses three core challenges documented in Industry 4.0 research:

* **Real-World Industrial Need:** Systematic reviews of Industry 4.0 manufacturing confirm that continuous IIoT telemetry monitoring paired with machine learning significantly reduces unplanned downtime and maintenance overhead compared to legacy inspection schedules (Zonta et al., 2020; Çınar et al., 2020).
* **Overcoming the "Black-Box" Barrier on the Shop Floor:** Maintenance technicians rarely act on an opaque probability score without knowing which physical subsystem is degrading. Integrating Explainable AI (XAI) methods like SHAP bridges the gap between statistical predictions and actionable engineering decisions (Matzka, 2020).
* **On-Premise Data Privacy:** Manufacturing plants restrict transmitting operational telemetry to external cloud APIs due to intellectual property and security policies, motivating our local LLM inference architecture via Ollama (`127.0.0.1:11434`).

### References
1. Zonta, T., Da Costa, C. A., da Rosa Righi, R., De Lima, M. J., Da Trindade, E. S., & Li, G. P. (2020). *Predictive maintenance in the Industry 4.0: A systematic literature review.* Computers & Industrial Engineering, 150, 106889.
2. Matzka, S. (2020). *Explainable Artificial Intelligence for Predictive Maintenance Applications.* Third International Conference on Artificial Intelligence for Industries (AI4I), IEEE, 69–74.
3. Çınar, Z. M., Abdussalam Nuhu, A., Zeeshan, Q., Korhan, O., Asmael, M., & Safaei, B. (2020). *Machine Learning in Predictive Maintenance towards Sustainable Smart Manufacturing in Industry 4.0.* Sustainability, 12(19), 8211.

---

## System Architecture & Data Flow

![System Architecture](docs/Architecture.png)

FaultSense AI is structured as a modular **five-layer Industrial IoT architecture** communicating through a single versioned REST endpoint (`POST /api/v1/predict`):

| Layer | Technologies | Responsibility |
| :--- | :--- | :--- |
| **1. IoT / Edge** | React Digital Twin (`MachineSimulator`) | Streams 5 live telemetry parameters every 1.2s with 4 fault scenarios (`Nominal`, `Heat Fault`, `Tool Wear`, `Power Surge`). |
| **2. Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS, Plotly | Interactive telemetry console, dual-axis animated Plotly trend charts, CSV batch log parser, and Markdown agent report viewer. |
| **3. Backend** | Python, FastAPI, Pydantic, Uvicorn | Schema validation, standardization using training statistics, and runtime feature engineering (`Temperature_Diff`, `Power`, `Tool_Wear_Torque`). |
| **4. ML & XAI** | LightGBM, scikit-learn, SHAP | Binary failure prediction (`threshold = 0.80`), rule-based failure-type classification (HDF, TWF, PWF, OSF), and SHAP `TreeExplainer`. |
| **5. Multi-Agent** | CrewAI, Ollama, Llama 3.1 (Local) | Sequential execution of **Senior Data Analyst Agent** and **Root Cause Maintenance Expert Agent** with graceful fallback if Ollama is offline. |

### Conditional Routing Flow
* **`p < 0.80` (NO Path):** Skips SHAP and CrewAI agents; immediately returns a *"No Failure"* report (`Low` risk) in under 1 second.
* **`p ≥ 0.80` (YES Path):** Applies physical failure-type rules $\rightarrow$ computes SHAP feature contributions $\rightarrow$ runs the two local CrewAI agents $\rightarrow$ returns a complete root-cause & maintenance action plan.

---

## Machine Learning Performance

The model was trained on a 10,000-reading industrial predictive maintenance dataset (7,000 train / 3,000 test) with a **3.6%** minority failure rate. SMOTE oversampling was evaluated and discarded due to high false-alarm rates; instead, we used LightGBM's cost-sensitive learning (`is_unbalance=True`), `GridSearchCV`, 9 engineered features, and a **0.80** decision threshold.

| Model Configuration (Test Set: 3,000 readings, 98 failures) | Precision | Recall | F1-Score | Accuracy |
| :--- | :---: | :---: | :---: | :---: |
| Baseline LightGBM (7 features, threshold 0.50) | 0.86 | 0.63 | 0.73 | 0.98 |
| SMOTE + LightGBM | 0.50 | 0.80 | 0.61 | 0.97 |
| **Final LightGBM (9 features, `is_unbalance=True`, threshold 0.80)** | **0.89** | **0.67** | **0.77** | **0.99** |

* **Macro-Averaged F1-Score:** `0.88`
* **Engineered Features:** `Temperature_Diff`, `Power`, and `Tool_Wear_Torque` (computed with the exact same pipeline at training and inference time to prevent training–serving skew).

---

## Project Structure

```text
FaultSense-AI/
├── backend/                  # FastAPI app, Pydantic schemas, LightGBM (.pkl), SHAP & CrewAI agents
├── frontend/                 # React 19 + Vite + TypeScript + Plotly + Edge Digital Twin simulator
├── docs/                     # Final Project Report (PDF) and Presentation (PDF)
├── .gitignore
└── README.md
```

---

## How to Run Locally

### Prerequisites
* **Python 3.10+**
* **Node.js 18+**
* **Ollama** installed locally with the `llama3.1` model pulled:
  ```bash
  ollama pull llama3.1
  ```

### 1. Start Local LLM (Ollama)
Ensure Ollama is running on `[http://127.0.0.1:11434](http://127.0.0.1:11434)`:
```bash
ollama serve
```
*(Note: Even if Ollama is not running, the backend handles graceful fallback and still returns the LightGBM prediction, failure type, and basic recommendation.)*

### 2. Start Backend (FastAPI)
```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
Swagger API docs will be available at `[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)`.

### 3. Start Frontend (React + Vite)
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the local URL shown in the terminal (typically `http://localhost:5173`).

---

## Documentation
Full technical documentation, system diagrams, and simulation results are available in the [`docs/`](./docs) directory:
* **[Final Project Report](./docs/FaultSense_AI_Final_Report.pdf)**
* **[Project Presentation](./docs/FaultSense_AI_Presentation.pdf)**