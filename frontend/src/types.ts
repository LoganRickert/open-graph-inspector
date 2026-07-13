export type RawTag = {
  attr: "property" | "name" | "rel" | "other";
  key: string;
  content: string;
};

export type ImageProbe = {
  url: string;
  ok: boolean;
  content_type: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  error: string | null;
};

export type InspectResult = {
  input_url: string;
  final_url: string;
  status_code: number;
  og: Record<string, string | null>;
  twitter: Record<string, string | null>;
  html: {
    title: string | null;
    description: string | null;
    canonical: string | null;
    favicon: string | null;
  };
  resolved: {
    title: string | null;
    description: string | null;
    image: string | null;
    url: string | null;
    site_name: string | null;
    domain: string | null;
  };
  images: {
    og: ImageProbe | null;
    twitter: ImageProbe | null;
  };
  warnings: string[];
  raw_tags: RawTag[];
};

export type InspectErrorBody = {
  error: string;
  detail?: string;
};

export type PlatformId =
  | "facebook"
  | "messenger"
  | "x"
  | "linkedin"
  | "whatsapp"
  | "discord"
  | "code";

export type PreviewData = {
  title: string;
  description: string;
  image: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  url: string;
  domain: string;
  siteName: string | null;
  twitterCard: string | null;
};
