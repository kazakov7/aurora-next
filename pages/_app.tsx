import type { AppProps } from "next/app";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { CssBaseline } from "@mui/material";
import React, { useState } from "react";
import { light } from "../scss/MaterialTheme";
import { ApolloProvider } from "@apollo/client";
import { useApollo } from "../apollo/client";
import { I18nProvider } from "../libs/i18n";
import TravelChat from "../libs/components/ai/TravelChat";
import "../scss/app.scss";
import "../scss/travel-chat.scss";
import "../scss/pc/main.scss";
import "../scss/mobile/main.scss";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import "swiper/css/effect-fade";

export default function App({ Component, pageProps }: AppProps) {
  const [theme] = useState(createTheme(light));
  const client = useApollo(pageProps.initialApolloState);

  return (
    <I18nProvider>
      <ApolloProvider client={client}>
        <ThemeProvider theme={theme}>
          <CssBaseline />

          <Component {...pageProps} />
          {process.env.NEXT_PUBLIC_AURORA_AI_ENABLED !== "false" && <TravelChat />}
        </ThemeProvider>
      </ApolloProvider>
    </I18nProvider>
  );
}
