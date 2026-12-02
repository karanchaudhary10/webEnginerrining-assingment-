# Performance Report

## Before

| Metric | Value |
|----------|----------|
| Performance Score | 96 |
| FCP | 1.8s |
| LCP | 2.5s |
| TBT | 0ms |
| CLS | 0 |

## Changes

1. Added image dimensions
2. Added lazy loading
3. Verified route-based code splitting
4. Added cache-control headers

## After

(To be measured)

## Caching Strategy

| Resource | Cache Header |
|----------|----------|
| index.html | no-cache |
| hashed JS/CSS | public, max-age=31536000, immutable |
| images | max-age=31536000 |
| API responses | no-store |


