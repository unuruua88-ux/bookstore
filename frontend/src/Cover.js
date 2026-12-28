// Номын хавтас. Зураггүй бол нэрийн эхний үсгийг харуулна.
function Cover({ src, title }) {
  return src
    ? <img className="cover" src={src} alt="" />
    : <div className="cover blank" aria-hidden="true">{title.trim().charAt(0).toUpperCase()}</div>;
}

export default Cover;
