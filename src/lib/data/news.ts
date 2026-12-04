export interface ArticleSource {
    url?: string | null;
    title?: string | null;
    publisher?: string | null;
}

export interface NewsTimeScope {
    key: "daily";
    label: string;
    starts_at: string;
    ends_at: string;
}
export type NewsTrajectory = "developing_story" | "heating_up" | "cooling_off";
export interface NewsTrajectoryComponents {
    [key: string]: number | string | boolean | null | undefined;
}
