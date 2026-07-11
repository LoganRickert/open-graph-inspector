import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function WhatsAppPreview({ data }: Props) {
  return (
    <article className="preview preview-whatsapp">
      <div className="preview-whatsapp__bubble">
        <div
          className={
            data.image
              ? "preview-whatsapp__card"
              : "preview-whatsapp__card preview-whatsapp__card--no-image"
          }
        >
          {data.image ? (
            <div className="preview-whatsapp__thumb">
              <img src={data.image} alt="" />
            </div>
          ) : null}
          <div className="preview-whatsapp__body">
            <h3 className="preview-whatsapp__title">{data.title}</h3>
            {data.description ? (
              <p className="preview-whatsapp__desc">{data.description}</p>
            ) : null}
            <p className="preview-whatsapp__domain">{data.domain}</p>
          </div>
        </div>
        <p className="preview-whatsapp__link">{data.url}</p>
      </div>
    </article>
  );
}
