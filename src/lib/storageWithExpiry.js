/**
 * Sistema de persistência com expiração automática
 * Salva dados no localStorage com timestamp de expiração (24 horas)
 */

const DEFAULT_TTL = 24 * 60 * 60 * 1000; // 24 horas em milissegundos

/**
 * Salva dados no localStorage com expiração
 * @param {string} key - Chave para armazenar os dados
 * @param {any} data - Dados a serem salvos
 * @param {number} ttl - Tempo de vida em milissegundos (padrão: 24 horas)
 */
export function saveWithExpiry(key, data, ttl = DEFAULT_TTL) {
  try {
    const expiresAt = Date.now() + ttl;
    const item = {
      data,
      expiresAt,
    };
    localStorage.setItem(key, JSON.stringify(item));
    console.log(`✅ Dados salvos em ${key} (expira em ${new Date(expiresAt).toLocaleString('pt-BR')})`);
  } catch (error) {
    console.error(`❌ Erro ao salvar em ${key}:`, error);
    // Se o localStorage estiver cheio, tenta limpar dados expirados
    if (error.name === 'QuotaExceededError') {
      console.warn('⚠️ localStorage cheio, limpando dados expirados...');
      clearExpiredItems();
      // Tenta salvar novamente após limpar
      try {
        const expiresAt = Date.now() + ttl;
        const item = { data, expiresAt };
        localStorage.setItem(key, JSON.stringify(item));
        console.log(`✅ Dados salvos após limpeza em ${key}`);
      } catch (retryError) {
        console.error(`❌ Erro ao salvar após limpeza:`, retryError);
      }
    }
  }
}

/**
 * Carrega dados do localStorage se ainda não expiraram
 * @param {string} key - Chave dos dados
 * @returns {any|null} - Dados ou null se expirado/não existir
 */
export function loadWithExpiry(key) {
  try {
    const itemStr = localStorage.getItem(key);
    if (!itemStr) {
      return null;
    }

    const item = JSON.parse(itemStr);
    const now = Date.now();

    // Verifica se expirou
    if (now > item.expiresAt) {
      console.log(`⏰ Dados em ${key} expiraram, removendo...`);
      localStorage.removeItem(key);
      return null;
    }

    // Calcula tempo restante
    const remainingTime = item.expiresAt - now;
    const remainingHours = Math.floor(remainingTime / (60 * 60 * 1000));
    const remainingMinutes = Math.floor((remainingTime % (60 * 60 * 1000)) / (60 * 1000));
    console.log(`📦 Dados carregados de ${key} (expira em ${remainingHours}h ${remainingMinutes}m)`);

    return item.data;
  } catch (error) {
    console.error(`❌ Erro ao carregar de ${key}:`, error);
    // Se houver erro, remove o item corrompido
    localStorage.removeItem(key);
    return null;
  }
}

/**
 * Remove dados do localStorage
 * @param {string} key - Chave dos dados
 */
export function remove(key) {
  try {
    localStorage.removeItem(key);
    console.log(`🗑️ Dados removidos de ${key}`);
  } catch (error) {
    console.error(`❌ Erro ao remover ${key}:`, error);
  }
}

/**
 * Limpa todos os dados expirados do localStorage
 */
export function clearExpiredItems() {
  try {
    const keys = Object.keys(localStorage);
    const now = Date.now();
    let clearedCount = 0;

    keys.forEach((key) => {
      try {
        const itemStr = localStorage.getItem(key);
        if (itemStr) {
          const item = JSON.parse(itemStr);
          // Se tem estrutura de expiração e está expirado, remove
          if (item.expiresAt && now > item.expiresAt) {
            localStorage.removeItem(key);
            clearedCount++;
          }
        }
      } catch (e) {
        // Ignora itens que não são do nosso formato
      }
    });

    if (clearedCount > 0) {
      console.log(`🧹 ${clearedCount} item(s) expirado(s) removido(s)`);
    }
  } catch (error) {
    console.error('❌ Erro ao limpar itens expirados:', error);
  }
}

/**
 * Verifica se uma chave existe e está válida (não expirada)
 * @param {string} key - Chave a verificar
 * @returns {boolean}
 */
export function hasValidKey(key) {
  const data = loadWithExpiry(key);
  return data !== null;
}

/**
 * Obtém o tempo restante até a expiração (em milissegundos)
 * @param {string} key - Chave dos dados
 * @returns {number|null} - Tempo restante ou null se não existir/expirar
 */
export function getTimeRemaining(key) {
  try {
    const itemStr = localStorage.getItem(key);
    if (!itemStr) {
      return null;
    }

    const item = JSON.parse(itemStr);
    const now = Date.now();

    if (now > item.expiresAt) {
      return null;
    }

    return item.expiresAt - now;
  } catch (error) {
    return null;
  }
}
