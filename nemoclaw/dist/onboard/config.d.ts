export type EndpointType = "build" | "ncp" | "nim-local" | "vllm" | "ollama" | "gemini" | "custom";
export type ProviderFamily = "nvidia" | "openai-compatible" | "gemini" | "custom";
export interface ProviderMetadata {
    family: ProviderFamily;
    providerName: string;
    providerType: string;
    credentialEnv: string;
    credentialDefault?: string;
    configKeys?: Record<string, string>;
}
export interface NemoClawOnboardConfig {
    endpointType: EndpointType;
    endpointUrl: string;
    ncpPartner: string | null;
    model: string;
    profile: string;
    credentialEnv: string;
    onboardedAt: string;
    providerMetadata?: ProviderMetadata;
}
export declare function loadOnboardConfig(): NemoClawOnboardConfig | null;
export declare function saveOnboardConfig(config: NemoClawOnboardConfig): void;
export declare function clearOnboardConfig(): void;
//# sourceMappingURL=config.d.ts.map