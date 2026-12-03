---
title: "Beyond the Benchmark: Localizing Released Autonomous Driving Models to Real Vehicles"
author: "Morui Zhu, Deyuan Qu, Qi Chen, Qing Yang"
date: "2026-11-24"
journal: "arXiv preprint arXiv:2611.31814, 2026"
external_url: "https://arxiv.org/abs/2611.31814"
description: "R2R (Released-to-Real) finds what breaks when a released driving model moves to a new vehicle, and corrects only that part — keeping the model's weights."
tags:
  - "Autonomous Driving"
  - "Reinforcement Learning"
  - "Perception"
---

A released driving model can score well on its benchmark and still fail on a different vehicle. **R2R (Released-to-Real)** locates where a released model is tied to its source sensors, data, and execution, and corrects only those parts.

- **Planning:** Human-Anchored RL (HA-RL) post-trains a released diffusion planner on ordinary driving logs from the target vehicle, raising closed-loop success from 82.2% to 95.2% — with rollouts 19× cheaper than generative closed-loop RL and no world model.
- **Perception:** target cameras are re-rendered into each detector's training camera setup, then its spatial and temporal representations are corrected — training-free, weights frozen, no target labels. On a five-camera rig, a released multi-camera detector's vehicle mAP rises from 0.041 to 0.420.

- **arXiv:** [2611.31814](https://arxiv.org/abs/2611.31814)
- **Project page (interactive 3D closed-loop replays):** [released-to-real.github.io](https://released-to-real.github.io)
