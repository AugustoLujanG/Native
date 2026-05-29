#!/bin/bash
corepack enable && corepack prepare pnpm@9.15.9 --activate
pnpm install
pnpm run start:dev
