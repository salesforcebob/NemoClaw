"use strict";
// SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
Object.defineProperty(exports, "__esModule", { value: true });
exports.cliOnboard = cliOnboard;
const node_child_process_1 = require("node:child_process");
const config_js_1 = require("../onboard/config.js");
const prompt_js_1 = require("../onboard/prompt.js");
const validate_js_1 = require("../onboard/validate.js");
const ENDPOINT_TYPES = ["build", "ncp", "nim-local", "vllm", "ollama", "gemini", "custom"];
const BUILD_ENDPOINT_URL = "https://integrate.api.nvidia.com/v1";
const GEMINI_ENDPOINT_URL = "https://generativelanguage.googleapis.com/v1beta/openai/";
const HOST_GATEWAY_URL = "http://host.openshell.internal";
const DEFAULT_MODELS = [
    { id: "nvidia/nemotron-3-super-120b-a12b", label: "Nemotron 3 Super 120B" },
    { id: "nvidia/llama-3.1-nemotron-ultra-253b-v1", label: "Nemotron Ultra 253B" },
    { id: "nvidia/llama-3.3-nemotron-super-49b-v1.5", label: "Nemotron Super 49B v1.5" },
    { id: "nvidia/nemotron-3-nano-30b-a3b", label: "Nemotron 3 Nano 30B" },
];
const GEMINI_MODELS = [
    { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
    { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro (preview)" },
    { id: "gemini-3.1-flash-preview", label: "Gemini 3.1 Flash (preview)" },
];
function resolveProviderMetadata(endpointType) {
    switch (endpointType) {
        case "build":
            return {
                family: "nvidia",
                providerName: "nvidia-nim",
                providerType: "openai",
                credentialEnv: "NVIDIA_API_KEY",
                configKeys: { OPENAI_BASE_URL: BUILD_ENDPOINT_URL },
            };
        case "ncp":
            return {
                family: "nvidia",
                providerName: "nvidia-ncp",
                providerType: "openai",
                credentialEnv: "NVIDIA_API_KEY",
            };
        case "nim-local":
            return {
                family: "openai-compatible",
                providerName: "nim-local",
                providerType: "openai",
                credentialEnv: "NIM_API_KEY",
            };
        case "vllm":
            return {
                family: "openai-compatible",
                providerName: "vllm-local",
                providerType: "openai",
                credentialEnv: "OPENAI_API_KEY",
                credentialDefault: "dummy",
            };
        case "ollama":
            return {
                family: "openai-compatible",
                providerName: "ollama-local",
                providerType: "openai",
                credentialEnv: "OPENAI_API_KEY",
                credentialDefault: "ollama",
            };
        case "gemini":
            return {
                family: "gemini",
                providerName: "gemini",
                providerType: "openai",
                credentialEnv: "GOOGLE_API_KEY",
                configKeys: { OPENAI_BASE_URL: GEMINI_ENDPOINT_URL },
            };
        case "custom":
            return {
                family: "custom",
                providerName: "custom",
                providerType: "openai",
                credentialEnv: "OPENAI_API_KEY",
            };
    }
}
function resolveProfile(endpointType) {
    switch (endpointType) {
        case "build":
            return "default";
        case "ncp":
            return "ncp";
        case "nim-local":
            return "nim-local";
        case "vllm":
            return "vllm";
        case "ollama":
            return "ollama";
        case "gemini":
            return "gemini";
        case "custom":
            return "custom";
    }
}
function resolveProviderName(endpointType) {
    return resolveProviderMetadata(endpointType).providerName;
}
function resolveCredentialEnv(endpointType) {
    return resolveProviderMetadata(endpointType).credentialEnv;
}
function isNonInteractive(opts) {
    if (!opts.endpoint || !opts.model)
        return false;
    const ep = opts.endpoint;
    if (endpointRequiresApiKey(ep) && !opts.apiKey)
        return false;
    if ((ep === "ncp" || ep === "nim-local" || ep === "gemini" || ep === "custom") && !opts.endpointUrl)
        return false;
    if (ep === "ncp" && !opts.ncpPartner)
        return false;
    return true;
}
function endpointRequiresApiKey(endpointType) {
    return (endpointType === "build" ||
        endpointType === "ncp" ||
        endpointType === "nim-local" ||
        endpointType === "gemini" ||
        endpointType === "custom");
}
function defaultCredentialForEndpoint(endpointType) {
    const metadata = resolveProviderMetadata(endpointType);
    return metadata.credentialDefault ?? "";
}
function detectOllama() {
    const installed = testCommand("command -v ollama >/dev/null 2>&1");
    const running = testCommand("curl -sf http://localhost:11434/api/tags >/dev/null 2>&1");
    return { installed, running };
}
function testCommand(command) {
    try {
        (0, node_child_process_1.execSync)(command, { encoding: "utf-8", stdio: "ignore", shell: "/bin/bash" });
        return true;
    }
    catch {
        return false;
    }
}
function showConfig(config, logger) {
    logger.info(`  Endpoint:    ${config.endpointType} (${config.endpointUrl})`);
    if (config.ncpPartner) {
        logger.info(`  NCP Partner: ${config.ncpPartner}`);
    }
    logger.info(`  Model:       ${config.model}`);
    logger.info(`  Credential:  $${config.credentialEnv}`);
    logger.info(`  Profile:     ${config.profile}`);
    logger.info(`  Onboarded:   ${config.onboardedAt}`);
}
function execOpenShell(args) {
    return (0, node_child_process_1.execFileSync)("openshell", args, {
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "pipe"],
    });
}
function buildProviderArgs(metadata, apiKey, endpointUrl) {
    const args = [
        "provider",
        "create",
        "--name",
        metadata.providerName,
        "--type",
        metadata.providerType,
        "--credential",
        `${metadata.credentialEnv}=${apiKey}`,
    ];
    const configKeys = metadata.configKeys ?? { OPENAI_BASE_URL: endpointUrl };
    for (const [key, value] of Object.entries(configKeys)) {
        args.push("--config", `${key}=${value}`);
    }
    return args;
}
function buildProviderUpdateArgs(providerName, credentialEnv, apiKey, configKeys) {
    const args = [
        "provider",
        "update",
        providerName,
        "--credential",
        `${credentialEnv}=${apiKey}`,
    ];
    for (const [key, value] of Object.entries(configKeys)) {
        args.push("--config", `${key}=${value}`);
    }
    return args;
}
async function cliOnboard(opts) {
    const { logger } = opts;
    const nonInteractive = isNonInteractive(opts);
    logger.info("NemoClaw Onboarding");
    logger.info("-------------------");
    // Step 0: Check existing config
    const existing = (0, config_js_1.loadOnboardConfig)();
    if (existing) {
        logger.info("");
        logger.info("Existing configuration found:");
        showConfig(existing, logger);
        logger.info("");
        if (!nonInteractive) {
            const reconfigure = await (0, prompt_js_1.promptConfirm)("Reconfigure?", false);
            if (!reconfigure) {
                logger.info("Keeping existing configuration.");
                return;
            }
        }
    }
    // Step 1: Endpoint Selection
    let endpointType;
    if (opts.endpoint) {
        if (!ENDPOINT_TYPES.includes(opts.endpoint)) {
            logger.error(`Invalid endpoint type: ${opts.endpoint}. Must be one of: ${ENDPOINT_TYPES.join(", ")}`);
            return;
        }
        endpointType = opts.endpoint;
    }
    else {
        const ollama = detectOllama();
        if (ollama.running) {
            logger.info("Detected Ollama on localhost:11434. Using it for onboarding.");
            endpointType = "ollama";
        }
        else {
            endpointType = (await (0, prompt_js_1.promptSelect)("Select your inference endpoint:", [
                {
                    label: "NVIDIA Build (build.nvidia.com)",
                    value: "build",
                    hint: "recommended — zero infra, free credits",
                },
                {
                    label: "Google Gemini",
                    value: "gemini",
                    hint: "Google AI models via Gemini API",
                },
                {
                    label: "NVIDIA Cloud Partner (NCP)",
                    value: "ncp",
                    hint: "dedicated capacity, SLA-backed",
                },
                {
                    label: "Self-hosted NIM",
                    value: "nim-local",
                    hint: "your own NIM container deployment",
                },
                {
                    label: "Local vLLM",
                    value: "vllm",
                    hint: "local development",
                },
                {
                    label: "Local Ollama",
                    value: "ollama",
                    hint: ollama.installed ? "installed locally" : "localhost:11434",
                },
            ]));
        }
    }
    // Step 2: Endpoint URL resolution
    let endpointUrl;
    let ncpPartner = null;
    switch (endpointType) {
        case "build":
            endpointUrl = BUILD_ENDPOINT_URL;
            break;
        case "gemini":
            endpointUrl = opts.endpointUrl ?? GEMINI_ENDPOINT_URL;
            break;
        case "ncp":
            ncpPartner = opts.ncpPartner ?? (await (0, prompt_js_1.promptInput)("NCP partner name"));
            endpointUrl =
                opts.endpointUrl ??
                    (await (0, prompt_js_1.promptInput)("NCP endpoint URL (e.g., https://partner.api.nvidia.com/v1)"));
            break;
        case "nim-local":
            endpointUrl =
                opts.endpointUrl ??
                    (await (0, prompt_js_1.promptInput)("NIM endpoint URL", "http://nim-service.local:8000/v1"));
            break;
        case "vllm":
            endpointUrl = `${HOST_GATEWAY_URL}:8000/v1`;
            break;
        case "ollama":
            endpointUrl = opts.endpointUrl ?? `${HOST_GATEWAY_URL}:11434/v1`;
            break;
        case "custom":
            endpointUrl = opts.endpointUrl ?? (await (0, prompt_js_1.promptInput)("Custom endpoint URL"));
            break;
    }
    if (!endpointUrl) {
        logger.error("No endpoint URL provided. Aborting.");
        return;
    }
    const providerMetadata = resolveProviderMetadata(endpointType);
    const credentialEnv = providerMetadata.credentialEnv;
    const requiresApiKey = endpointRequiresApiKey(endpointType);
    // Step 3: Credential
    let apiKey = defaultCredentialForEndpoint(endpointType);
    if (requiresApiKey) {
        if (opts.apiKey) {
            apiKey = opts.apiKey;
        }
        else {
            const envKey = process.env[credentialEnv];
            if (envKey) {
                logger.info(`Detected ${credentialEnv} in environment (${(0, validate_js_1.maskApiKey)(envKey)})`);
                const useEnv = nonInteractive ? true : await (0, prompt_js_1.promptConfirm)("Use this key?");
                if (useEnv) {
                    apiKey = envKey;
                }
                else {
                    const keySource = endpointType === "gemini"
                        ? "https://aistudio.google.com/app/apikey"
                        : "https://build.nvidia.com/settings/api-keys";
                    logger.info(`Get an API key from: ${keySource}`);
                    apiKey = await (0, prompt_js_1.promptInput)(`Enter your ${credentialEnv}`);
                }
            }
            else {
                const keySource = endpointType === "gemini"
                    ? "https://aistudio.google.com/app/apikey"
                    : "https://build.nvidia.com/settings/api-keys";
                logger.info(`Get an API key from: ${keySource}`);
                apiKey = await (0, prompt_js_1.promptInput)(`Enter your ${credentialEnv}`);
            }
        }
    }
    else {
        logger.info(`No API key required for ${endpointType}. Using local credential value '${apiKey}'.`);
    }
    if (!apiKey) {
        logger.error("No API key provided. Aborting.");
        return;
    }
    // Step 4: Validate API Key
    // For local endpoints (vllm, ollama, nim-local), validation is best-effort since the
    // service may not be running yet during onboarding.
    const isLocalEndpoint = endpointType === "vllm" || endpointType === "ollama" || endpointType === "nim-local";
    const isGemini = endpointType === "gemini";
    logger.info("");
    logger.info(`Validating ${requiresApiKey ? "credential" : "endpoint"} against ${endpointUrl}...`);
    const validation = await (0, validate_js_1.validateApiKey)(apiKey, endpointUrl, isGemini);
    if (!validation.valid) {
        if (isLocalEndpoint) {
            logger.warn(`Could not reach ${endpointUrl} (${validation.error ?? "unknown error"}). Continuing anyway — the service may not be running yet.`);
        }
        else {
            logger.error(`API key validation failed: ${validation.error ?? "unknown error"}`);
            const keySource = endpointType === "gemini"
                ? "https://aistudio.google.com/app/apikey"
                : "https://build.nvidia.com/settings/api-keys";
            logger.info(`Check your key at ${keySource}`);
            return;
        }
    }
    else {
        logger.info(`${requiresApiKey ? "Credential" : "Endpoint"} valid. ${String(validation.models.length)} model(s) available.`);
    }
    // Step 5: Model Selection
    let model;
    if (opts.model) {
        model = opts.model;
    }
    else {
        let modelOptions;
        if (endpointType === "gemini") {
            const geminiModels = validation.models.filter((m) => m.includes("gemini"));
            modelOptions = geminiModels.length > 0
                ? geminiModels.map((id) => ({ label: id, value: id }))
                : GEMINI_MODELS.map((m) => ({ label: `${m.label} (${m.id})`, value: m.id }));
        }
        else {
            const nemotronModels = validation.models.filter((m) => m.includes("nemotron"));
            modelOptions = nemotronModels.length > 0
                ? nemotronModels.map((id) => ({ label: id, value: id }))
                : DEFAULT_MODELS.map((m) => ({ label: `${m.label} (${m.id})`, value: m.id }));
        }
        model = await (0, prompt_js_1.promptSelect)("Select your primary model:", modelOptions);
    }
    // Step 6: Resolve profile
    const profile = resolveProfile(endpointType);
    const providerName = resolveProviderName(endpointType);
    // Step 7: Confirmation
    logger.info("");
    logger.info("Configuration summary:");
    logger.info(`  Endpoint:    ${endpointType} (${endpointUrl})`);
    if (ncpPartner) {
        logger.info(`  NCP Partner: ${ncpPartner}`);
    }
    logger.info(`  Model:       ${model}`);
    logger.info(`  API Key:     ${requiresApiKey ? (0, validate_js_1.maskApiKey)(apiKey) : "not required (local provider)"}`);
    logger.info(`  Credential:  $${credentialEnv}`);
    logger.info(`  Profile:     ${profile}`);
    logger.info(`  Provider:    ${providerName}`);
    logger.info("");
    if (!nonInteractive) {
        const proceed = await (0, prompt_js_1.promptConfirm)("Apply this configuration?");
        if (!proceed) {
            logger.info("Onboarding cancelled.");
            return;
        }
    }
    // Step 8: Apply
    logger.info("");
    logger.info("Applying configuration...");
    // 7a: Create/update provider
    const configKeys = providerMetadata.configKeys ?? { OPENAI_BASE_URL: endpointUrl };
    try {
        execOpenShell(buildProviderArgs(providerMetadata, apiKey, endpointUrl));
        logger.info(`Created provider: ${providerName}`);
    }
    catch (err) {
        const stderr = err instanceof Error && "stderr" in err ? String(err.stderr) : "";
        if (stderr.includes("AlreadyExists") || stderr.includes("already exists")) {
            try {
                execOpenShell(buildProviderUpdateArgs(providerName, credentialEnv, apiKey, configKeys));
                logger.info(`Updated provider: ${providerName}`);
            }
            catch (updateErr) {
                const updateStderr = updateErr instanceof Error && "stderr" in updateErr
                    ? String(updateErr.stderr)
                    : "";
                logger.error(`Failed to update provider: ${updateStderr || String(updateErr)}`);
                return;
            }
        }
        else {
            logger.error(`Failed to create provider: ${stderr || String(err)}`);
            return;
        }
    }
    // 7b: Set inference route
    try {
        execOpenShell(["inference", "set", "--provider", providerName, "--model", model]);
        logger.info(`Inference route set: ${providerName} -> ${model}`);
    }
    catch (err) {
        const stderr = err instanceof Error && "stderr" in err ? String(err.stderr) : "";
        logger.error(`Failed to set inference route: ${stderr || String(err)}`);
        return;
    }
    // 7c: Save config
    (0, config_js_1.saveOnboardConfig)({
        endpointType,
        endpointUrl,
        ncpPartner,
        model,
        profile,
        credentialEnv,
        providerMetadata,
        onboardedAt: new Date().toISOString(),
    });
    // Step 9: Success
    logger.info("");
    logger.info("Onboarding complete!");
    logger.info("");
    logger.info(`  Endpoint:   ${endpointUrl}`);
    logger.info(`  Model:      ${model}`);
    logger.info(`  Credential: $${credentialEnv}`);
    logger.info("");
    logger.info("Next steps:");
    logger.info("  openclaw nemoclaw launch     # Bootstrap sandbox");
    logger.info("  openclaw nemoclaw status     # Check configuration");
}
//# sourceMappingURL=onboard.js.map