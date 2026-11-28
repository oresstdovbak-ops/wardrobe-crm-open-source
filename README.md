# Wardrobe CRM

Відкрита CRM під ліцензією [MIT](LICENSE) для роботи з товарами, замовленнями й чатами. Фронтенд використовує React і Vite, а сервер працює на Express і PostgreSQL.

## Локальний запуск

1. Налаштуй і запусти [бекенд](https://github.com/oresstdovbak-ops/stanok-backend-open-source) на порту 4000.
2. У цьому репозиторії виконай:

   ```sh
   npm ci
   npm run dev
   ```

3. Відкрий адресу, яку виведе Vite, і створи обліковий запис. Якщо бекенд працює на іншій адресі, задай `VITE_API_URL` перед запуском або збіркою.

`npm test` запускає тести, `npm run build` створює збірку в `dist/`.
