---
title:
  page: "Switch NemoClaw Inference Models at Runtime"
  nav: "Switch Inference Models"
description: "Change the active inference model without restarting the sandbox."
keywords: ["switch nemoclaw inference model", "change inference runtime"]
topics: ["generative_ai", "ai_agents"]
tags: ["openclaw", "openshell", "inference_routing"]
content:
  type: how_to
  difficulty: technical_beginner
  audience: ["developer", "engineer"]
status: published
---

<!--
  SPDX-FileCopyrightText: Copyright (c) 2025-2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
  SPDX-License-Identifier: Apache-2.0
-->

# Switch Inference Models at Runtime

Change the active inference model while the sandbox is running.
No restart is required.

## Prerequisites

- A running NemoClaw sandbox.
- The OpenShell CLI on your `PATH`.

## Switch to a Different Model

### NVIDIA Models

Set the provider to `nvidia-nim` and specify a model from [build.nvidia.com](https://build.nvidia.com):

```console
$ openshell inference set --provider nvidia-nim --model nvidia/nemotron-3-super-120b-a12b
```

This requires the `NVIDIA_API_KEY` environment variable.
The `nemoclaw onboard` command stores this key in `~/.nemoclaw/credentials.json` on first run.

### Google Gemini Models

Set the provider to `gemini` and specify a Gemini model:

```console
$ openshell inference set --provider gemini --model gemini-2.5-pro
```

This requires the `GOOGLE_API_KEY` environment variable.
Get an API key from [Google AI Studio](https://aistudio.google.com/app/apikey).

## Verify the Active Model

Run the status command to confirm the change:

```console
$ openclaw nemoclaw status
```

Add the `--json` flag for machine-readable output:

```console
$ openclaw nemoclaw status --json
```

The output includes the active provider, model, and endpoint.

## Available Models

### NVIDIA Models

The following models are available with the `nvidia-nim` provider:

| Model ID | Label | Context Window | Max Output |
|---|---|---|---|
| `nvidia/nemotron-3-super-120b-a12b` | Nemotron 3 Super 120B | 131,072 | 8,192 |
| `nvidia/llama-3.1-nemotron-ultra-253b-v1` | Nemotron Ultra 253B | 131,072 | 4,096 |
| `nvidia/llama-3.3-nemotron-super-49b-v1.5` | Nemotron Super 49B v1.5 | 131,072 | 4,096 |
| `nvidia/nemotron-3-nano-30b-a3b` | Nemotron 3 Nano 30B | 131,072 | 4,096 |

### Google Gemini Models

The following models are available with the `gemini` provider:

| Model ID | Label | Context Window | Max Output |
|---|---|---|---|
| `gemini-2.5-pro` | Gemini 2.5 Pro | 1,048,576 | 8,192 |
| `gemini-2.5-flash` | Gemini 2.5 Flash | 1,048,576 | 8,192 |
| `gemini-3.1-pro-preview` | Gemini 3.1 Pro (preview) | 2,097,152 | 8,192 |
| `gemini-3.1-flash-preview` | Gemini 3.1 Flash (preview) | 1,048,576 | 8,192 |

Note: Preview models may change or be deprecated. Use stable versions for production.

## Related Topics

- [Inference Profiles](../reference/inference-profiles.md) for full profile configuration details.
