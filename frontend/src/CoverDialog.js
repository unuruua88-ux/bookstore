import { useEffect, useRef } from 'react';
import { coverUrl } from './api';

// Хавтсыг томоор харуулна. Хаах товч, Esc эсвэл дэлгэцийн аль нэг хэсэгт дарахад хаагдана.
function CoverDialog({ book, title, t, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="cover-dialog" aria-label={title} onCancel={onClose} onClick={onClose}>
      <img src={coverUrl(book)} alt={t.coverAlt(title)} />
      <button type="button">{t.close}</button>
    </dialog>
  );
}

export default CoverDialog;
