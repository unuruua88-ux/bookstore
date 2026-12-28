import * as browserApi from './browserApi';
import * as serverApi from './serverApi';

// Веб хувилбар (Vercel) өгөгдлөө хөтөч дээр, компьютерын хувилбар серверт хадгална.
export const inBrowser = process.env.REACT_APP_STORAGE === 'browser';
const storage = inBrowser ? browserApi : serverApi;

export const { getBooks, saveBook, deleteBook, getSales, sellBook, cancelSale, coverUrl } = storage;
