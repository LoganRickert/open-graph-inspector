import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function LinkedInPreview({ data }: Props) {
  return (
    <article className="preview preview-linkedin">
      <div className="preview-linkedin__card">
        {data.image ? (
          <div className="preview-linkedin__media">
            <img src={data.image} alt="" />
          </div>
        ) : (
          <div className="preview-linkedin__media preview-linkedin__media--empty">
            No image
          </div>
        )}
        <div className="preview-linkedin__body">
          <h3 className="preview-linkedin__title">{data.title}</h3>
          <p className="preview-linkedin__domain">{data.domain}</p>
        </div>
      </div>
    </article>
  );
}
