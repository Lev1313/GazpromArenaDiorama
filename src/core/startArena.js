export async function startArena({ load, ready, failed }) {
  try {
    await load();
  } catch (error) {
    const message = error?.code === 'ARENA_WEBGL_STARTUP'
      ? 'Не удалось запустить 3D. Попробуй обновить страницу или открыть игру в браузере с поддержкой WebGL 2.'
      : 'Не удалось загрузить игру. Проверь подключение и попробуй снова.';
    failed(message, error);
    return;
  }
  ready();
}
