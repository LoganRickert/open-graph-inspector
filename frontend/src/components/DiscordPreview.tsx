import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function DiscordPreview({ data }: Props) {
  return (
    <article className="preview preview-discord">
      <div className="preview-discord__embed">
        <div className="preview-discord__bar" aria-hidden />
        <div className="preview-discord__content">
          {data.siteName || data.domain ? (
            <p className="preview-discord__site">{data.siteName || data.domain}</p>
          ) : null}
          <h3 className="preview-discord__title">{data.title}</h3>
          {data.description ? (
            <p className="preview-discord__desc">{data.description}</p>
          ) : null}
          {data.image ? (
            <div className="preview-discord__media">
              <img src={data.image} alt="" />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
