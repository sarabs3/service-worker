// Simple Service Worker Example

const CACHE_NAME = 'my-app-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/styles.css',
  '/script.js'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .catch((error) => {
        console.log('Service Worker: Cache failed', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Service Worker: Clearing old cache');
            return caches.delete(cache);
          }
        })
      );
    })
  );
});

// Fetch event - demonstrate network interception
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  console.log('Service Worker: Intercepting request to', url.pathname);

  // Intercept API requests to /api/* endpoints
  if (url.pathname.startsWith('/api/')) {
    console.log('Service Worker: Handling API request', url.pathname);

    event.respondWith(handleApiRequest(event.request));
    return;
  }

  // For non-API requests, use cache-first strategy
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) {
          console.log('Service Worker: Serving from cache', url.pathname);
          return response;
        }

        console.log('Service Worker: Fetching from network', url.pathname);
        return fetch(event.request)
          .then((networkResponse) => {
            // Optionally cache the response
            if (event.request.method === 'GET') {
              return caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse.clone());
                return networkResponse;
              });
            }
            return networkResponse;
          });
      })
      .catch(() => {
        console.log('Service Worker: Fetch failed, offline mode');
        return new Response('Offline - content not available', {
          status: 503,
          statusText: 'Service Unavailable'
        });
      })
  );
});

// Handle API requests with mock data
function handleApiRequest(request) {
  const url = new URL(request.url);

  // Mock API endpoint: /api/data
  if (url.pathname === '/api/data') {
    console.log('Service Worker: Returning mock data for /api/data');

    const mockData = {
      success: true,
      message: 'This response was intercepted by the Service Worker!',
      data: {
        users: [
          { id: 1, name: 'Alice Johnson', email: 'alice@example.com' },
          { id: 2, name: 'Bob Smith', email: 'bob@example.com' },
          { id: 3, name: 'Charlie Brown', email: 'charlie@example.com' }
        ],
        timestamp: new Date().toISOString(),
        source: 'Service Worker Cache'
      },
      intercepted: true
    };

    return new Response(JSON.stringify(mockData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Served-By': 'Service Worker'
      }
    });
  }

  // Mock API endpoint: /api/user/:id
  const userMatch = url.pathname.match(/^\/api\/user\/(\d+)$/);
  if (userMatch) {
    const userId = userMatch[1];
    console.log(`Service Worker: Returning mock user data for ID ${userId}`);

    const mockUser = {
      success: true,
      data: {
        id: parseInt(userId),
        name: `User ${userId}`,
        email: `user${userId}@example.com`,
        role: 'member',
        lastLogin: new Date().toISOString()
      },
      intercepted: true,
      source: 'Service Worker'
    };

    return new Response(JSON.stringify(mockUser), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Served-By': 'Service Worker'
      }
    });
  }

  // For unknown API endpoints, try network first, fallback to error
  console.log('Service Worker: Unknown API endpoint, trying network');
  return fetch(request)
    .catch(() => {
      return new Response(JSON.stringify({
        success: false,
        error: 'API endpoint not available offline',
        intercepted: true
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    });
}

// Listen for messages from the client
self.addEventListener('message', (event) => {
  console.log('Service Worker: Message received', event.data);

  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});
