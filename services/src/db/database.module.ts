import { Pool } from '@neondatabase/serverless';
import { Global, Module } from '@nestjs/common';
import { defineRelations } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema.js';

export const DRIZZLE_DB = 'DRIZZLE_DB';

const relations = defineRelations(schema);

export type DrizzleDB = NeonDatabase<typeof relations>;

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE_DB,
      useFactory: () => {
        const connectionString = process.env.DATABASE_URL;

        if (!connectionString) {
          throw new Error('DATABASE_URL is not set');
        }

        const pool = new Pool({ connectionString });

        return drizzle({
          client: pool,
          relations,
        });
      },
    },
  ],
  exports: [DRIZZLE_DB],
})
export class DatabaseModule {}
