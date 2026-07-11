import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function XPreview({ data }: Props) {
  const card = (data.twitterCard || "").toLowerCase();
  const large = card === "summary_large_image" && Boolean(data.image);

  if (large && data.image) {
    return (
      <article className="preview preview-x">
        <div className="preview-x__card preview-x__card--large">
          <div className="preview-x__media">
            <img src={data.image} alt="" />
            <span className="preview-x__domain-chip">{data.domain}</span>
          </div>
          <div className="preview-x__body">
            <h3 className="preview-x__title">{data.title}</h3>
            {data.description ? (
              <p className="preview-x__desc">{data.description}</p>
            ) : null}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="preview preview-x">
      <div className="preview-x__card preview-x__card--summary">
        {data.image ? (
          <div className="preview-x__thumb">
            <img src={data.image} alt="" />
          </div>
        ) : (
          <div className="preview-x__thumb preview-x__thumb--empty" />
        )}
        <div className="preview-x__body">
          <p className="preview-x__domain">{data.domain}</p>
          <h3 className="preview-x__title">{data.title}</h3>
          {data.description ? (
            <p className="preview-x__desc">{data.description}</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
