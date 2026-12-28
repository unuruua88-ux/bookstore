import { useEffect, useRef } from 'react';
import { coverUrl } from './api';

// Хавтсыг томоор харуулна. Хаах товч, Esc эсвэл дэлгэцийн аль нэг хэсэгт дарахад хаагдана.
function CoverDialog({ book, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="cover-dialog" aria-label={book.title} onCancel={onClose} onClick={onClose}>
      <img src={coverUrl(book)} alt={`${book.title} номын хавтас`} />
      <button type="button">Хаах</button>
    </dialog>
  );
}

export default CoverDialog;
