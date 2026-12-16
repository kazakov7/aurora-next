import React, { useEffect, useRef } from "react";
import type { NextPage } from "next";
import { useQuery, useReactiveVar } from "@apollo/client";
import { userVar } from "../apollo/store";
import withLayoutMain from "../libs/components/layout/LayoutHome";
import Hero from "../libs/components/homepage/Hero";
import TrendingDestinations from "../libs/components/homepage/TrendingDestinations";
import SpecialStays from "../libs/components/homepage/SpecialStays";
import Experiences from "../libs/components/homepage/Experiences";
import CommunityCurators from "../libs/components/homepage/CommunityCurators";
import TravelPartners from "../libs/components/homepage/TravelPartners";
import LiveDispatches from "../libs/components/homepage/LiveDispatches";
import {
  GET_POPULAR_DESTINATIONS_BY_BOOKINGS,
  GET_TOP_AGENTS,
  GET_TOP_PROPERTIES,
  GET_TOP_TRAVELERS,
  GET_TRENDING_DESTINATIONS,
} from "../apollo/ranking/query";
import { GET_TOURS } from "../apollo/user/query";
import { Destination } from "../libs/types/destination/destination";
import { Property } from "../libs/types/property/property";
import { Tour } from "../libs/types/tour/tour";
import { Member } from "../libs/types/member/member";
import { RankingAgent, RankingList } from "../libs/types/ranking/ranking";
import { AgentType } from "../libs/enums/agent.enum";
import { Direction } from "../libs/enums/common.enum";

const rankingOptions = {
  fetchPolicy: "cache-and-network" as const,
  notifyOnNetworkStatusChange: true,
  ssr: false,
};

interface HomeProps {
  authChecked: boolean;
}

const Home: NextPage<HomeProps> = ({ authChecked }) => {
  const memberId = useReactiveVar(userVar)._id;
  const previousMember = useRef(memberId);
  const personalOptions = {
    ...rankingOptions,
    fetchPolicy: "no-cache" as const,
    skip: !authChecked,
  };

  /** APOLLO REQUESTS **/
  const trending = useQuery<{
    getTrendingDestinations?: RankingList<Destination>;
  }>(GET_TRENDING_DESTINATIONS, {
    ...rankingOptions,
    variables: { input: { limit: 6 } },
  });

  const properties = useQuery<{ getTopProperties?: RankingList<Property> }>(
    GET_TOP_PROPERTIES,
    { ...personalOptions, variables: { input: { limit: 8 } } },
  );

  const tours = useQuery<{ getTours?: RankingList<Tour> }>(GET_TOURS, {
    ...rankingOptions,
    variables: {
      input: {
        page: 1,
        limit: 8,
        sort: "tourViews",
        direction: Direction.DESC,
        search: {},
      },
    },
  });

  const travelers = useQuery<{ getTopTravelers?: RankingList<Member> }>(
    GET_TOP_TRAVELERS,
    { ...personalOptions, variables: { input: { limit: 4 } } },
  );

  const hotelAgents = useQuery<{ getTopAgents?: RankingList<RankingAgent> }>(
    GET_TOP_AGENTS,
    {
      ...rankingOptions,
      variables: { input: { agentType: AgentType.HOTEL, limit: 4 } },
    },
  );

  const tourAgents = useQuery<{ getTopAgents?: RankingList<RankingAgent> }>(
    GET_TOP_AGENTS,
    {
      ...rankingOptions,
      variables: { input: { agentType: AgentType.TOUR, limit: 4 } },
    },
  );

  const popularDestinations = useQuery<{
    getPopularDestinationsByBookings?: RankingList<Destination>;
  }>(GET_POPULAR_DESTINATIONS_BY_BOOKINGS, {
    ...rankingOptions,
    variables: { input: { limit: 5 } },
  });

  /** LIFECYCLES **/
  const refreshStays = properties.refetch;
  const refreshTravelers = travelers.refetch;
  useEffect(() => {
    const changed = previousMember.current !== memberId;
    previousMember.current = memberId;
    if (authChecked && changed) {
      void Promise.allSettled([refreshStays(), refreshTravelers()]);
    }
  }, [authChecked, memberId, refreshStays, refreshTravelers]);

  /** HANDLERS **/
  const refetchCurators = async (): Promise<void> => {
    await travelers.refetch();
  };

  return (
    <div className="home-page-container">
      <Hero />
      <TrendingDestinations
        destinations={trending.data?.getTrendingDestinations?.list ?? []}
        loading={trending.loading}
        error={trending.error}
      />
      <SpecialStays
        key={`stays-${memberId}`}
        properties={properties.data?.getTopProperties?.list ?? []}
        loading={!authChecked || properties.loading}
        error={properties.error}
      />
      <Experiences
        tours={tours.data?.getTours?.list ?? []}
        loading={tours.loading}
        error={tours.error}
      />
      <CommunityCurators
        key={`travelers-${memberId}`}
        travelers={travelers.data?.getTopTravelers?.list ?? []}
        loading={!authChecked || travelers.loading}
        error={travelers.error}
        refetchCurators={refetchCurators}
        authChecked={authChecked}
      />
      <TravelPartners
        hotelAgents={hotelAgents.data?.getTopAgents?.list ?? []}
        tourAgents={tourAgents.data?.getTopAgents?.list ?? []}
        loading={hotelAgents.loading || tourAgents.loading}
        error={hotelAgents.error || tourAgents.error}
      />
      <LiveDispatches
        destinations={
          popularDestinations.data?.getPopularDestinationsByBookings?.list ?? []
        }
        loading={popularDestinations.loading}
        error={popularDestinations.error}
      />
    </div>
  );
};

export default withLayoutMain(Home);
