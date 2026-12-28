import { useState } from 'react';
import { coverUrl } from './api';
import Cover from './Cover';
import { resizeImage } from './resizeImage';

const EMPTY = { title: '', author: '', year: '', category: '', price: '', stock: '1' };
const MAX_YEAR = new Date().getFullYear() + 1;

function BookForm({ t, book, categories, busy, onSave, onCancel }) {
  const [values, setValues] = useState(book || EMPTY);

  const [cover, setCover] = useState(undefined); // undefined: өөрчлөөгүй, null: устгасан, текст: шинэ зураг
  const [coverError, setCoverError] = useState('');

  const coverSrc = cover === undefined && book?.cover ? coverUrl(book) : cover;

  const pickCover = async (event) => {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    setCoverError('');
    try {
      setCover(await resizeImage(file));
    } catch (error) {
      setCoverError(error.code);
    }
    input.value = ''; // ижил файлыг дахин сонгох боломжтой болгоно
  };

  const field = (name) => ({
    id: name,
    value: values[name],
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const { title, author, category } = values;
    onSave({
      title,
      author,
      category,
      year: Number(values.year),
      price: Number(values.price),
      stock: Number(values.stock),
      cover,
    });
  };

  return (
    <section className="panel" aria-labelledby="form-title">
      <h2 id="form-title">{book ? t.form.editTitle : t.form.addTitle}</h2>
      <form onSubmit={handleSubmit}>
        <div className="fields">
          <div className="field wide">
            <label htmlFor="title">{t.form.title}</label>
            <input {...field('title')} maxLength="200" required autoFocus />
          </div>
          <div className="field wide">
            <label htmlFor="author">{t.form.author}</label>
            <input {...field('author')} maxLength="200" required />
          </div>
          <div className="field wide">
            <label htmlFor="category">{t.form.category}</label>
            <input {...field('category')} maxLength="100" list="categories" placeholder={t.form.categoryHint} />
            <datalist id="categories">
              {categories.map((category) => <option key={category} value={category} />)}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="year">{t.form.year}</label>
            <input {...field('year')} type="number" min="1000" max={MAX_YEAR} required />
          </div>
          <div className="field">
            <label htmlFor="price">{t.form.price}</label>
            <input {...field('price')} type="number" min="0" max="1000000000" required />
          </div>
          <div className="field">
            <label htmlFor="stock">{t.form.stock}</label>
            <input {...field('stock')} type="number" min="0" max="1000000" required />
          </div>
        </div>
        <div className="cover-field">
          <Cover src={coverSrc} title={values.title} />
          <div>
            <label htmlFor="cover">{t.form.cover}</label>
            <input id="cover" type="file" accept="image/*" onChange={pickCover} />
            {coverSrc && <button type="button" onClick={() => setCover(null)}>{t.form.removeCover}</button>}
            {coverError && <p className="field-error" role="alert">{t.errors[coverError] || t.errors.unknown}</p>}
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="primary" disabled={busy}>{t.form.save}</button>
          <button type="button" onClick={onCancel} disabled={busy}>{t.form.cancel}</button>
        </div>
      </form>
    </section>
  );
}

export default BookForm;
