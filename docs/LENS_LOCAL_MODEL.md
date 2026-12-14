# Independent open-weight Lens pilot

The independent model path is an optional owner-operated Ollama bridge using Qwen2.5 1.5B (Apache-2.0, approximately 986 MB quantized download). It is not trained by spyll. and is not deployed publicly. The model selects and orders already verified evidence; it cannot invent academic answer text. This is a limited generative-guidance pilot, not a general-purpose chatbot.

## Run on a laptop
1. Install Ollama from its official website, then explicitly run `ollama pull qwen2.5:1.5b`. Keep Ollama bound to loopback.
2. Run `npm run lens:local` in a checkout. This service binds to 127.0.0.1:8788.
3. Run `npm run dev` and open the dev URL. The Vite proxy forwards only /api/lens-local requests to the bridge.
4. Ask a syllabus question with source evidence. Choose Organise with local Qwen if the installed model is detected. The original source answer always remains.
5. For a local production build, set VITE_LENS_SELF_HOSTED=true before building and use Vite preview locally. The regular Vercel build does not set this flag.

No automatic model downloads, external inference, secrets in the client, or paid service. Do not expose the Ollama port or this bridge directly to the public internet. A public deployment would need an approved compute host, authentication, rate limits, abuse monitoring, privacy review and real model-quality validation. Automated tests use mocked inference; actual hardware model execution still requires the owner's laptop or approved host.

References: https://ollama.com/library/qwen2.5:1.5b and https://docs.ollama.com/capabilities/structured-outputs

## Real-model acceptance check
With Ollama and the local bridge running, execute `npm run lens:smoke` in another terminal. It submits only synthetic median-calculation evidence and checks the actual model's returned labels and IDs. A passing smoke check is not a general answer-quality evaluation. No model is installed or downloaded by this command.
