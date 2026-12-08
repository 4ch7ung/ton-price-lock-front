import { useContext, useState, useEffect } from "react";
import { TonClient } from "@ton/ton";
import { NetworkContext } from "../context/NetworkContext";
import { Network } from "../utils/types";
import { singletonHook } from 'react-singleton-hook';
import { TONCENTER_HOST, throttledAdapter, toncenterApiKey } from "../api/toncenter";

// Глобальный объект для хранения клиентов
const tonClientCache: Partial<Record<Network, TonClient>> = {};

function getTonClient(network: Network): TonClient {
  let client = tonClientCache[network];
  if (!client) {
    client = new TonClient({
      endpoint: TONCENTER_HOST[network] + "api/v2/jsonRPC",
      apiKey: toncenterApiKey(network),
      httpAdapter: throttledAdapter(network),
      timeout: 15000,
    });
    tonClientCache[network] = client;
  }
  return client;
}

export function useTonClientHook() {
  const network = useContext(NetworkContext);
  const [client, setClient] = useState<TonClient | null>(null);

  useEffect(() => {
    setClient(getTonClient(network));
  }, [network]);

  return client;
}

export const useTonClient = singletonHook(null, useTonClientHook);
