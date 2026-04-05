# Architecture Decisions & Trade-offs

## 1. Which APIs did you choose and why?
- **Primary API**: [Exchangerate-API (Open Endpoint)](https://open.er-api.com/v6/latest/USD)
  - *Why*: It's free, generally reliable for non-commercial/testing use, doesn't require an API key to get started quickly, and returns comprehensive rate data.
- **Fallback API**: [Frankfurter API](https://api.frankfurter.app/latest?from=USD)
  - *Why*: It's an open-source API tracking European Central Bank rates. It has no rate limits and no API key requirement, making it a perfect, frictionless fallback.

## 2. What's your fallback strategy when an API fails?
The strategy revolves around Graceful Degradation:
1. Try the primary API with a short timeout (3 seconds). If the API fails, times out, or returns an error, catch the exception.
2. Instantly call the fallback API with a slightly longer timeout (4 seconds) to give it a chance to succeed.
3. If both APIs fail (e.g., global network issue or extreme rate limiting), drop into the **Caching Layer**. 
4. The cache returns the last successfully retrieved data for that specific base currency, ensuring the service never crashes and the user still sees values.

## 3. How do you handle conflicting data from different sources?
We prioritize the Primary API as the single source of truth when it is available. If it goes down, we rely entirely on the Fallback API. We do not aggregate or average the two because that could introduce mathematical inconsistencies and confuse users tracking specific movements. We clearly tell the user which source provided the current data so they understand where it came from. In Frankfurter, the base currency is inherently 1.0, so we normalize the output before sending it to the client to ensure the data structure remains identical regardless of the source.

## 4. What does the user see when things fail or data is stale?
A dynamic "Freshness Indicator" badge is always visible:
- **Green ("Live Data")**: Primary API is working perfectly.
- **Yellow ("Slightly Delayed")**: Primary failed, but Fallback succeeded.
- **Orange ("Offline Mode")**: Both APIs failed; showing cached data from previous requests.
- **Red ("Connection Error")**: Total failure and no cache exists.
The goal is to maintain *trust* by being transparent rather than failing silently or hiding the fact that data might be delayed.

## 5. Did you do anything to improve the staleness of data? If so, what?
- Implemented an **In-memory Cache** on the backend. Every successful request overwrites the cache for that base currency with a timestamp. This allows us to serve data even during complete external outages.
- The frontend auto-refreshes data every 5 minutes in the background to ensure users don't have to manually refresh to get updated rates.

## 6. What did you cut to ship in 60 minutes?
- **Database/Redis Cache**: An in-memory object was used instead of Redis to save setup time. Memory resets on server restart.
- **Time Series / Historical Data**: Cut out completely. Focused purely on real-time and fallback for the free-tier.
- **Premium API Logic**: Only built the free-tier logic with public endpoints. Didn't route users via JWT/Auth to a premium tier.

## 7. What would you add with more time?
- **Redis integration** for a persistent distributed cache so that a backend restart doesn't drop the fallback data.
- **Authentication (JWT)** to separate Free vs. Paid users and route their requests to the respective external APIs (e.g., routing paid users to a premium low-latency provider).
- **WebSockets / Server-Sent Events (SSE)** instead of polling every 5 minutes on the frontend for true "real-time" data feel.

## 8. Any other thoughts you had while building this out.
The primary cause of lost trust is not *slow* data, but *inconsistent or broken* UI. By catching network errors gracefully, normalizing the payload structure from different APIs, and having a polished, visually calming React UI (using Tailwind), users will feel they are using a premium product even on the free tier. Transparency is better than fake perfection.
