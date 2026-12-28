// code нь i18n файлуудын errors хэсгийн түлхүүр. Ингэснээр алдаа сонгосон хэл дээр харагдана.
export default class AppError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
