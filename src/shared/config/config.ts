import 'dotenv/config';
import convict from 'convict';
import validator from 'convict-format-with-validator';

convict.addFormats(validator);

export const config = convict({
  authTokenTtl: {
    env: 'AUTH_TOKEN_TTL',
    format: 'nat',
    default: 86400
  },
  dbPort: {
    env: 'DB_PORT',
    format: 'port',
    default: null,
    nullable: false
  },
  dbName: {
    env: 'DB_NAME',
    format: (value: unknown) => {
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new Error('Missing required parameter \'dbName\'');
      }
    },
    default: null,
    nullable: false
  },
  port: {
    env: 'PORT',
    format: 'port',
    default: null,
    nullable: false
  },
  dbHost: {
    env: 'DB_HOST',
    format: 'ipaddress',
    default: null,
    nullable: false
  },
  salt: {
    env: 'SALT',
    format: (value: unknown) => {
      if (typeof value !== 'string' || value.trim().length === 0) {
        throw new Error('SALT must be a non-empty string');
      }
    },
    default: '',
    nullable: false
  },
  uploadDirectory: {
    env: 'UPLOAD_DIR',
    format: String,
    default: 'uploads'
  },
  jwtSecret: {
    env: 'JWT_SECRET',
    default: '',
    format: (value: unknown) => {
      if (typeof value !== 'string' || !/^[0-9a-f]{64}$/i.test(value)) {
        throw new Error('JWT_SECRET должен содержать 64 шестнадцатеричных символа');
      }
    }
  }
});

export type AppConfig = typeof config;
