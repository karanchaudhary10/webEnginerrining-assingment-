# BUILD.md

# Build Analysis Report

## Before

### Baseline

Before route-level code splitting, the application was bundled primarily into a single entry chunk (`index-*.js`). This served as the baseline for comparison.

### Summary

| Metric | Before |
|----------|----------|
| JS File Count | 1 main JS bundle |
| Largest Chunk | index-*.js |
| Loading Strategy | Single bundle |

---

## After

### Build Output

```text
dist/assets/Home-BImIZ9f5.js         0.16 kB   gzip: 0.16 kB
dist/assets/Login-BsilSdyt.js        0.16 kB   gzip: 0.16 kB
dist/assets/NotFound-MUx6CN9G.js     0.16 kB   gzip: 0.17 kB
dist/assets/UserDetail-laSp_7w9.js   0.17 kB   gzip: 0.17 kB
dist/assets/Users-CNGuFjcK.js        2.62 kB   gzip: 1.27 kB
dist/assets/index-DqL60Cs8.js       12.55 kB   gzip: 4.35 kB
dist/assets/react-vendor-DtPz3u0n.js 285.31 kB gzip: 89.80 kB
```

### Summary

| Metric | After |
|----------|----------|
| JS File Count | 7 |
| Largest Chunk | react-vendor-DtPz3u0n.js |
| Largest Chunk Size | 285.31 kB |
| Largest Chunk Gzip | 89.80 kB |

---

## Before / After Table

| Metric | Before | After |
|----------|----------|----------|
| Bundle Strategy | Single Bundle | Split Chunks |
| Route Chunks | No | Yes |
| JS File Count | 1 | 7 |
| Largest Chunk | index-*.js | react-vendor-DtPz3u0n.js |
| Lazy Loading | No | Yes |

### Result

Using React.lazy() created separate route chunks that are downloaded only when the corresponding route is visited. This improves initial page load performance and reduces the amount of JavaScript required for the first render.

---

## Chunk Map

| Chunk | Content |
|----------|----------|
| react-vendor-DtPz3u0n.js | React, React DOM, React Router DOM |
| index-DqL60Cs8.js | Shared application code |
| Home-BImIZ9f5.js | Home route |
| Login-BsilSdyt.js | Login route |
| NotFound-MUx6CN9G.js | Not Found route |
| UserDetail-laSp_7w9.js | User Detail route |
| Users-CNGuFjcK.js | Users route |

---

## Treemap Screenshot

Treemap generated using:

```text
dist/stats.html
```

Insert screenshot below:

screenshots/treemap.png

---

## Top 3 Offenders

| Module | Size | Action |
|----------|----------|----------|
| react-router-dom | Large | Accept (required for routing) |
| react-dom | Large | Accept (core React dependency) |
| react | Large | Accept (core framework dependency) |

### Notes

The largest modules belong to the React ecosystem and are essential application dependencies. They were isolated into a dedicated vendor chunk to improve browser caching.

---

## Webpack Mapping

Equivalent webpack configuration:

```js
module.exports = {
  entry: './src/main.jsx',

  output: {
    filename: '[name].[contenthash].js',
    clean: true,
  },

  optimization: {
    splitChunks: {
      chunks: 'all',
    },
  },

  module: {
    rules: [
      {
        test: /\.jsx?$/,
        use: 'babel-loader',
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
};
```

### Mapping Explanation

- Vite entry point corresponds to webpack `entry`.
- Hashed filenames correspond to webpack `[contenthash]`.
- React.lazy() uses dynamic imports similar to webpack code splitting.
- Vite chunk generation corresponds to webpack `optimization.splitChunks`.

---

## Cache Note

Hashed filenames enable aggressive browser caching.

Example:

```text
index.abc123.js
index.xyz789.js
```

Whenever file contents change, the generated hash also changes. This means browsers can safely cache assets indefinitely because a new deployment automatically generates a different filename.

Recommended cache header:

```text
Cache-Control: public, max-age=31536000, immutable
```

Because filenames change when content changes, users automatically receive updated files after deployment while keeping the benefits of long-term caching.

---

## Environment Mode Comparison

### Production Mode

```bash
npm run build
```

Characteristics:

- Code minification enabled
- Tree shaking enabled
- Smaller bundle size
- Better runtime performance
- Optimized asset delivery

Environment value:

```js
import.meta.env.MODE === "production"
```

### Development Mode

```bash
npx vite build --mode development
```

Characteristics:

- Less optimization
- Easier debugging
- Larger bundle sizes
- Development environment variables loaded

Environment value:

```js
import.meta.env.MODE === "development"
```

---

## Conclusion

Route-level code splitting was implemented using React.lazy() and Suspense. Separate chunks were generated for Home, Login, Users, User Detail, and Not Found routes. A dedicated vendor chunk was created for React dependencies. These changes reduce the initial download size, improve caching behavior, and provide better loading performance for end users.