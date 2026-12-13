import type {RequestHandler} from 'express';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import multer from 'multer';
import {extension} from 'mime-types';
import {nanoid} from 'nanoid';
import {HttpError} from './http-error.js';
import type {IMiddleware} from './middleware.interface.js';

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const jpegSignature = [0xff, 0xd8, 0xff];

function getImageMimeType(data: Uint8Array): string | undefined {
  if (pngSignature.every((byte, index) => data[index] === byte)) {
    return 'image/png';
  }

  if (jpegSignature.every((byte, index) => data[index] === byte)) {
    return 'image/jpeg';
  }

  return undefined;
}

export class UploadAvatarMiddleware implements IMiddleware {
  private readonly parseAvatar = multer({
    storage: multer.memoryStorage(),
    limits: {fileSize: 2 * 1024 * 1024, files: 1, fields: 0}
  }).single('avatar');

  public execute: RequestHandler = async (req, res, next) => {
    await new Promise<void>((resolve, reject) => {
      this.parseAvatar(req, res, (error?: unknown) => {
        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
          reject(new HttpError(413, 'Аватар должен быть не больше 2 МБ'));
        } else if (error) {
          reject(new HttpError(400, 'Не удалось прочитать файл аватара'));
        } else {
          resolve();
        }
      });
    });

    const file = req.file;
    if (!file) {
      throw new HttpError(400, 'Передайте файл в поле avatar');
    }

    const data = new Uint8Array(file.buffer.buffer, file.buffer.byteOffset, file.buffer.byteLength);
    const mimeType = getImageMimeType(data);
    const suffix = mimeType ? extension(mimeType) : false;
    if (!suffix) {
      throw new HttpError(400, 'Допустимы только изображения JPG и PNG');
    }

    const directory: string = req.app.locals.uploadDirectory;
    const filename = `${nanoid()}.${suffix === 'jpeg' ? 'jpg' : suffix}`;
    const path = join(directory, filename);

    await mkdir(directory, {recursive: true});
    await writeFile(path, data, {flag: 'wx'});

    file.filename = filename;
    file.path = path;
    next();
  };
}
