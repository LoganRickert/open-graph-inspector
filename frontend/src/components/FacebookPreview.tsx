import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function FacebookPreview({ data }: Props) {
  return (
    <article className="preview preview-facebook">
      <div className="preview-facebook__card">
        {data.image ? (
          <div className="preview-facebook__media">
            <img src={data.image} alt="" />
          </div>
        ) : (
          <div className="preview-facebook__media preview-facebook__media--empty">
            No image
          </div>
        )}
        <div className="preview-facebook__body">
          <p className="preview-facebook__domain">{data.domain.toUpperCase()}</p>
          <h3 className="preview-facebook__title">{data.title}</h3>
          {data.description ? (
            <p className="preview-facebook__desc">{data.description}</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
