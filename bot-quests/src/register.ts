import * as dotenv from 'dotenv';

import { BotApplicationOptions } from 'drz-ts-botapplication/src/types/BotApplicationOptions';

import BotApplication from "drz-ts-botapplication";

//load environment variables

dotenv.config({
  path:
    __dirname +
    '/../.env' +
    (process.env.NODE_ENV ? '.' + process.env.NODE_ENV : ''),
});

const opts: BotApplicationOptions = {
  basePath: __dirname
};


const app = new BotApplication(opts);

app.registerCommands();

