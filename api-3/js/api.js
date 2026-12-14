/**
 * api.js - VALORANT API Client
 * Public endpoint: https://valorant-api.com/v1
 */
const Api = (() => {
  const BASE_URL = 'https://valorant-api.com/v1';
  const listCache = {};
  const listPromises = {};

  const sortByName = (items) =>
    items.sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));

  const fetchCachedList = async (key, endpoint, label, transformFn = (items) => items, forceRefresh = false) => {
    if (!forceRefresh && listCache[key]) {
      return { success: true, data: listCache[key] };
    }
    if (!forceRefresh && listPromises[key]) {
      return listPromises[key];
    }

    listPromises[key] = (async () => {
      try {
        const res = await fetch(`${BASE_URL}${endpoint}`);
        if (!res.ok) {
          throw new Error(`API returned status ${res.status}`);
        }
        const json = await res.json();
        if (!json || !Array.isArray(json.data)) {
          throw new Error(`Malformed ${label} response`);
        }
        const sorted = sortByName(transformFn(json.data));
        listCache[key] = sorted;
        return { success: true, data: sorted };
      } catch (err) {
        console.error(`Failed to fetch ${label}:`, err);
        return { success: false, error: err.message };
      } finally {
        listPromises[key] = null;
      }
    })();

    return listPromises[key];
  };

  const fetchCachedByUuid = async (listKey, endpoint, uuid, label) => {
    if (!uuid) return { success: false, error: 'No UUID provided' };

    const cachedList = listCache[listKey];
    if (cachedList) {
      const found = cachedList.find(item => item.uuid.toLowerCase() === uuid.toLowerCase());
      if (found) return { success: true, data: found };
    }

    try {
      const res = await fetch(`${BASE_URL}${endpoint}/${uuid}`);
      if (!res.ok) {
        if (res.status === 404) {
          return { success: false, notFound: true, error: `${label} not found` };
        }
        throw new Error(`API returned status ${res.status}`);
      }
      const json = await res.json();
      if (json && json.data) {
        return { success: true, data: json.data };
      }
      throw new Error(`${label} data missing in response`);
    } catch (err) {
      console.error(`Failed to fetch ${label.toLowerCase()} ${uuid}:`, err);
      return { success: false, error: err.message };
    }
  };

  return {
    getPlayableAgents(forceRefresh = false) {
      return fetchCachedList('agents', '/agents?isPlayableCharacter=true', 'agents', undefined, forceRefresh);
    },

    getAgentByUuid(uuid) {
      return fetchCachedByUuid('agents', '/agents', uuid, 'Agent');
    },

    getMaps(forceRefresh = false) {
      return fetchCachedList('maps', '/maps', 'maps', undefined, forceRefresh);
    },

    getMapByUuid(uuid) {
      return fetchCachedByUuid('maps', '/maps', uuid, 'Map');
    },

    getPlayerCards(forceRefresh = false) {
      return fetchCachedList('playerCards', '/playercards', 'player cards', undefined, forceRefresh);
    },

    getSprays(forceRefresh = false) {
      return fetchCachedList(
        'sprays',
        '/sprays',
        'sprays',
        (items) => items.filter(s => !s.isNullSpray && (s.fullTransparentIcon || s.displayIcon)),
        forceRefresh
      );
    },

    getWeapons(forceRefresh = false) {
      return fetchCachedList('weapons', '/weapons', 'weapons', undefined, forceRefresh);
    },

    getBuddies(forceRefresh = false) {
      return fetchCachedList(
        'buddies',
        '/buddies',
        'buddies',
        (items) => items.filter(b => b.displayIcon),
        forceRefresh
      );
    },

    /**
     * Fetch API version
     * GET /version
     */
    async getVersion() {
      try {
        const res = await fetch(`${BASE_URL}/version`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const json = await res.json();
        return { success: true, data: json.data };
      } catch (err) {
        console.warn('Failed to fetch API version:', err);
        return { success: false, error: err.message };
      }
    }
  };
})();
