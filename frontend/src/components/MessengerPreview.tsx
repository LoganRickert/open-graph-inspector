import { isCompactMetaImage } from "../api";
import type { PreviewData } from "../types";

type Props = { data: PreviewData };

export function MessengerPreview({ data }: Props) {
  const compact = isCompactMetaImage(data);
  const dimsKnown = data.imageWidth != null && data.imageHeight != null;

  return (
    <article className="preview preview-messenger">
      <div className="preview-messenger__thread">
        <p className="preview-messenger__link">{data.url}</p>
        <div
          className={
            compact
              ? "preview-messenger__card preview-messenger__card--compact"
              : "preview-messenger__card preview-messenger__card--large"
          }
        >
          {compact ? (
            <>
              {data.image ? (
                <div className="preview-messenger__thumb">
                  <img src={data.image} alt="" />
                </div>
              ) : (
                <div className="preview-messenger__thumb preview-messenger__thumb--empty" />
              )}
              <div className="preview-messenger__body">
                <h3 className="preview-messenger__title">{data.title}</h3>
                <p className="preview-messenger__domain">{data.domain}</p>
              </div>
            </>
          ) : (
            <>
              {data.image ? (
                <div className="preview-messenger__media">
                  <img src={data.image} alt="" />
                </div>
              ) : (
                <div className="preview-messenger__media preview-messenger__media--empty">
                  No image
                </div>
              )}
              <div className="preview-messenger__body">
                <h3 className="preview-messenger__title">{data.title}</h3>
                <p className="preview-messenger__domain">{data.domain}</p>
              </div>
            </>
          )}
        </div>
        {data.image && dimsKnown && compact ? (
          <p className="preview-messenger__hint">
            Compact layout: image is {data.imageWidth}×{data.imageHeight}. Meta uses a small
            thumbnail when under 600×315.
          </p>
        ) : !data.image ? (
          <p className="preview-messenger__hint">
            No og:image. Messenger will show a weak text-only preview.
          </p>
        ) : data.image && !dimsKnown ? (
          <p className="preview-messenger__hint">
            Image dimensions unknown. Messenger may fall back to a compact thumbnail until
            og:image:width and og:image:height are set or the image can be probed.
          </p>
        ) : null}
      </div>
    </article>
  );
}
