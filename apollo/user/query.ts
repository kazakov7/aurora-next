import { gql } from "@apollo/client";

export const GET_PROPERTY_AVAILABILITY = gql`
  query GetPropertyAvailability($input: PropertyAvailabilityInquiry!) {
    getPropertyAvailability(input: $input) {
      checkIn
      checkOut
    }
  }
`;

/**************************
 *         MEMBER         *
 *************************/

export const GET_MEMBER = gql`
  query GetMember($input: String!) {
    getMember(input: $input) {
      _id
      memberType
      memberStatus
      memberAuthType
      memberPhone
      memberEmail
      memberNick
      memberFullName
      memberImage
      memberDesc
      memberAddress
      memberFollowers
      memberFollowings
      memberLikes
      memberViews
      memberComments
      memberProperties
      memberTours
      memberArticles
      lastLoginAt
      accessToken
      deletedAt
      createdAt
      updatedAt
      meFollowed {
        followingId
        followerId
        myFollowing
      }
    }
  }
`;

/** Own-profile read used to verify a stored JWT; the server returns accessToken only when it authenticated the token **/
export const VERIFY_MEMBER_SESSION = gql`
  query VerifyMemberSession($input: String!) {
    getMember(input: $input) {
      _id
      memberType
      memberStatus
      memberAuthType
      memberPhone
      memberEmail
      memberNick
      memberFullName
      memberImage
      memberDesc
      memberAddress
      memberFollowers
      memberFollowings
      memberLikes
      memberViews
      memberComments
      memberProperties
      memberTours
      memberArticles
      accessToken
    }
  }
`;

/** Lightweight listing scan used to build real city filter chips (no distinct-city API exists) **/
export const GET_PROPERTY_CITIES = gql`
  query GetPropertyCities($input: PropertiesInquiry!) {
    getProperties(input: $input) {
      metaCounter { total }
      list {
        _id
        propertyCity
      }
    }
  }
`;

export const GET_PROPERTY_HOST = gql`
  query GetPropertyHost($input: String!) {
    getMember(input: $input) {
      _id
      memberType
      memberNick
      memberFullName
      memberImage
      memberDesc
      memberAddress
      memberFollowers
      memberProperties
      memberTours
      memberArticles
      meFollowed {
        followingId
        followerId
        myFollowing
      }
    }
  }
`;

export const GET_ALL_MEMBERS = gql`
  query GetAllMembers($input: MembersInquiry!) {
    getAllMembers(input: $input) {
      list {
        _id
        memberType
        memberStatus
        memberAuthType
        memberPhone
        memberEmail
        memberNick
        memberFullName
        memberImage
        memberDesc
        memberAddress
        memberFollowers
        memberFollowings
        memberLikes
        memberViews
        memberComments
        memberProperties
        memberTours
        memberArticles
        createdAt
        updatedAt
        meFollowed {
          followingId
          followerId
          myFollowing
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_HOME_EXPLORERS = gql`
  query GetHomeExplorers($input: MembersInquiry!) {
    getAllMembers(input: $input) {
      list {
        _id
        memberType
        memberNick
        memberFullName
        memberImage
        memberDesc
        memberFollowers
        memberProperties
        memberTours
        memberArticles
        meFollowed {
          followingId
          followerId
          myFollowing
        }
      }
    }
  }
`;

export const GET_MY_AGENT_APPLICATIONS = gql`
  query GetMyAgentApplications($input: AgentApplicationsInquiry!) {
    getMyAgentApplications(input: $input) {
      list {
        _id
        memberId
        agentType
        verificationStatus
        rejectionReason
        createdAt
        updatedAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_MEMBER_FOLLOWINGS = gql`
  query GetMemberFollowings($input: FollowInquiry!) {
    getMemberFollowings(input: $input) {
      list {
        _id
        followingId
        followerId
        createdAt
        followingData {
          _id
          memberType
          memberStatus
          memberNick
          memberFullName
          memberImage
          memberAddress
        }
        meFollowed {
          followingId
          followerId
          myFollowing
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_MY_FOLLOWING_IDS = gql`
  query GetMyFollowingIds($input: FollowInquiry!) {
    getMemberFollowings(input: $input) {
      list {
        _id
        followingId
      }
    }
  }
`;

export const GET_MEMBER_FOLLOWERS = gql`
  query GetMemberFollowers($input: FollowInquiry!) {
    getMemberFollowers(input: $input) {
      list {
        _id
        followingId
        followerId
        createdAt
        followerData {
          _id
          memberType
          memberStatus
          memberNick
          memberFullName
          memberImage
          memberAddress
        }
        meFollowed {
          followingId
          followerId
          myFollowing
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *      DESTINATION       *
 *************************/

export const GET_DESTINATIONS = gql`
  query GetDestinations($input: DestinationsInquiry!) {
    getDestinations(input: $input) {
      list {
        _id
        destinationStatus
        destinationName
        destinationSlug
        destinationCountry
        latitude
        longitude
        destinationImages
        destinationDesc
        destinationViews
        destinationLikes
        destinationComments
        destinationReviews
        destinationRating
        destinationProperties
        destinationTours
        createdAt
        updatedAt
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_DESTINATION = gql`
  query GetDestination($destinationId: String!) {
    getDestination(destinationId: $destinationId) {
      _id
      destinationStatus
      destinationName
      destinationSlug
      destinationCountry
      latitude
      longitude
      destinationImages
      destinationDesc
      destinationViews
      destinationLikes
      destinationComments
      destinationReviews
      destinationRating
      destinationProperties
      destinationTours
      createdAt
      updatedAt
      meLiked {
        memberId
        likeRefId
        myFavorite
      }
    }
  }
`;

/**************************
 *        PROPERTY        *
 *************************/

export const GET_PROPERTIES = gql`
  query GetProperties($input: PropertiesInquiry!) {
    getProperties(input: $input) {
      list {
        _id
        memberId
        destinationId
        propertyType
        propertyName
        propertyDesc
        propertyStatus
        propertyCity
        propertyAddress
        pricePerNight
        currency
        maxGuests
        bedrooms
        beds
        bathrooms
        amenities
        propertyImages
        propertyViews
        propertyLikes
        propertyBookings
        propertyRating
        propertyReviews
        propertyComments
        createdAt
        updatedAt
        memberData {
          _id
          memberNick
          memberFullName
          memberImage
        }
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_PROPERTY = gql`
  query GetProperty($propertyId: String!) {
    getProperty(propertyId: $propertyId) {
      _id
      memberId
      destinationId
      propertyType
      propertyName
      propertyDesc
      propertyStatus
      propertyCity
      propertyAddress
      pricePerNight
      currency
      maxGuests
      bedrooms
      beds
      bathrooms
      amenities
      propertyImages
      propertyViews
      propertyLikes
      propertyBookings
      propertyRating
      propertyReviews
      propertyComments
      createdAt
      updatedAt
      memberData {
        _id
        memberNick
        memberFullName
        memberImage
      }
      meLiked {
        memberId
        likeRefId
        myFavorite
      }
    }
  }
`;

export const GET_FAVORITES = gql`
  query GetFavorites($input: OrdinaryInquery!) {
    getFavorites(input: $input) {
      list {
        _id
        propertyType
        propertyName
        propertyDesc
        propertyCity
        propertyAddress
        pricePerNight
        currency
        propertyImages
        propertyViews
        propertyLikes
        propertyRating
        propertyReviews
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_VISITED = gql`
  query GetVisited($input: OrdinaryInquery!) {
    getVisited(input: $input) {
      list {
        _id
        propertyType
        propertyName
        propertyDesc
        propertyCity
        propertyAddress
        pricePerNight
        currency
        propertyImages
        propertyViews
        propertyLikes
        propertyRating
        propertyReviews
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_AGENT_PROPERTIES = gql`
  query GetAgentProperties($input: AgentPropertiesInquiry!) {
    getAgentProperties(input: $input) {
      list {
        _id
        destinationId
        propertyType
        propertyDesc
        maxGuests
        bedrooms
        beds
        bathrooms
        amenities
        propertyName
        propertyCity
        propertyAddress
        pricePerNight
        currency
        propertyStatus
        propertyImages
        propertyViews
        propertyLikes
        propertyBookings
        createdAt
        updatedAt
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *          TOUR          *
 *************************/

export const GET_TOURS = gql`
  query GetTours($input: ToursInquiry!) {
    getTours(input: $input) {
      list {
        _id
        memberId
        destinationId
        tourName
        tourDesc
        tourStatus
        tourPrice
        tourCurrency
        tourStartDate
        tourEndDate
        tourCapacity
        tourReservedSeats
        tourDepartureCountry
        tourDepartureCity
        tourDeparturePlace
        tourDestinationCity
        tourImages
        tourAdditionalInfo
        tourViews
        tourLikes
        tourComments
        tourRating
        tourReviews
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
        createdAt
        updatedAt
        memberData {
          _id
          memberNick
          memberFullName
          memberImage
        }
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_TOUR = gql`
  query GetTour($tourId: String!) {
    getTour(tourId: $tourId) {
      _id
      memberId
      destinationId
      tourName
      tourDesc
      tourStatus
      tourPrice
      tourCurrency
      tourStartDate
      tourEndDate
      tourCapacity
      tourReservedSeats
      tourDepartureCountry
      tourDepartureCity
      tourDeparturePlace
      tourDestinationCity
      tourImages
      tourAdditionalInfo
      tourViews
      tourLikes
      tourComments
      tourRating
      tourReviews
      createdAt
      updatedAt
      memberData {
        _id
        memberNick
        memberFullName
        memberImage
      }
      meLiked {
        memberId
        likeRefId
        myFavorite
      }
    }
  }
`;

export const GET_FAVORITE_TOURS = gql`
  query GetFavoriteTours($input: OrdinaryTourInquiry!) {
    getFavoriteTours(input: $input) {
      list {
        _id
        tourName
        tourDesc
        tourPrice
        tourCurrency
        tourImages
        tourStartDate
        tourEndDate
        tourDepartureCity
        tourDestinationCity
        tourRating
        tourReviews
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_VISITED_TOURS = gql`
  query GetVisitedTours($input: OrdinaryTourInquiry!) {
    getVisitedTours(input: $input) {
      list {
        _id
        tourName
        tourDesc
        tourPrice
        tourCurrency
        tourImages
        tourStartDate
        tourEndDate
        tourDepartureCity
        tourDestinationCity
        tourRating
        tourReviews
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_AGENT_TOURS = gql`
  query GetAgentTours($input: AgentToursInquiry!) {
    getAgentTours(input: $input) {
      list {
        _id
        destinationId
        tourName
        tourDesc
        tourDepartureCountry
        tourDepartureCity
        tourDeparturePlace
        tourDestinationCity
        tourAdditionalInfo
        tourStatus
        tourPrice
        tourCurrency
        tourStartDate
        tourEndDate
        tourCapacity
        tourReservedSeats
        tourImages
        createdAt
        updatedAt
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *        BOOKING         *
 *************************/

export const GET_MY_BOOKINGS = gql`
  query GetMyBookings($input: BookingsInquiry!) {
    getMyBookings(input: $input) {
      list {
        _id
        memberId
        bookingCategory
        bookingStatus
        bookingRefId
        checkIn
        checkOut
        bookingGuests
        bookingTotalPrice
        bookingCurrency
        bookingNote
        createdAt
        updatedAt
        propertyData {
          _id
          propertyName
          propertyImages
          propertyCity
          propertyAddress
          pricePerNight
          currency
          propertyRating
        }
        tourData {
          _id
          tourName
          tourImages
          tourPrice
          tourCurrency
          tourDepartureCity
          tourDestinationCity
          tourRating
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_MY_RATING = gql`
  query GetMyRating($reviewGroup: ReviewGroup!, $reviewRefId: String!) {
    getMyRating(reviewGroup: $reviewGroup, reviewRefId: $reviewRefId) {
      _id
      reviewGroup
      reviewRefId
      reviewRating
    }
  }
`;

/** Tab counters of My Bookings: totals only, one round trip **/
export const GET_MY_BOOKING_COUNTS = gql`
  query GetMyBookingCounts($all: BookingsInquiry!, $active: BookingsInquiry!) {
    all: getMyBookings(input: $all) {
      metaCounter {
        total
      }
    }
    active: getMyBookings(input: $active) {
      metaCounter {
        total
      }
    }
  }
`;

export const GET_AGENT_PROPERTY_BOOKINGS = gql`
  query GetAgentPropertyBookings($input: BookingsInquiry!) {
    getAgentPropertyBookings(input: $input) {
      list {
        _id
        memberId
        bookingCategory
        bookingStatus
        bookingRefId
        checkIn
        checkOut
        bookingGuests
        bookingTotalPrice
        bookingCurrency
        createdAt
        memberData {
          _id
          memberNick
          memberPhone
          memberFullName
        }
        propertyData {
          _id
          propertyName
          propertyCity
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_MY_TOUR_BOOKINGS = gql`
  query GetMyTourBookings($input: BookingsInquiry!) {
    getMyTourBookings(input: $input) {
      list {
        _id
        memberId
        bookingCategory
        bookingStatus
        bookingRefId
        checkIn
        checkOut
        bookingGuests
        bookingTotalPrice
        bookingCurrency
        createdAt
        tourData {
          _id
          tourName
          tourImages
          tourPrice
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_AGENT_TOUR_BOOKINGS = gql`
  query GetAgentTourBookings($input: BookingsInquiry!) {
    getAgentTourBookings(input: $input) {
      list {
        _id
        memberId
        bookingCategory
        bookingStatus
        bookingRefId
        checkIn
        checkOut
        bookingGuests
        bookingTotalPrice
        bookingCurrency
        createdAt
        memberData {
          _id
          memberNick
          memberPhone
          memberFullName
        }
        tourData {
          _id
          tourName
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *      BOARD-ARTICLE     *
 *************************/

export const GET_BOARD_ARTICLES = gql`
  query GetBoardArticles($input: BoardArticlesInquiry!) {
    getBoardArticles(input: $input) {
      list {
        _id
        articleCategory
        articleStatus
        articleTitle
        articleContent
        articleImage
        articleViews
        articleLikes
        articleComments
        memberId
        createdAt
        updatedAt
        memberData {
          _id
          memberNick
          memberFullName
          memberImage
        }
        meLiked {
          memberId
          likeRefId
          myFavorite
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_BOARD_ARTICLE = gql`
  query GetBoardArticle($articleId: String!) {
    getBoardArticle(articleId: $articleId) {
      _id
      articleCategory
      articleStatus
      articleTitle
      articleContent
      articleImage
      articleViews
      articleLikes
      articleComments
      memberId
      createdAt
      updatedAt
      memberData {
        _id
        memberNick
        memberFullName
        memberImage
      }
      meLiked {
        memberId
        likeRefId
        myFavorite
      }
    }
  }
`;

/**************************
 *         COMMENT        *
 *************************/

export const GET_COMMENTS = gql`
  query GetComments($input: CommentsInquiry!) {
    getComments(input: $input) {
      list {
        _id
        commentStatus
        commentGroup
        commentContent
        commentRefId
        memberId
        createdAt
        updatedAt
        memberData {
          _id
          memberNick
          memberFullName
          memberImage
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *      NOTIFICATION      *
 *************************/

export const GET_MY_NOTIFICATIONS = gql`
  query GetMyNotifications($input: NotificationsInquiry!) {
    getMyNotifications(input: $input) {
      list {
        _id
        receiverId
        authorId
        authorData {
          memberNick
          memberFullName
          memberImage
        }
        notificationType
        notificationStatus
        notificationGroup
        notificationRefId
        notificationTitle
        notificationDesc
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_UNREAD_NOTIFICATION_COUNT = gql`
  query GetUnreadNotificationCount {
    getUnreadNotificationCount
  }
`;

/**************************
 *          CHAT          *
 *************************/

export const GET_MY_CHATS = gql`
  query GetMyChats($input: ChatsInquiry!) {
    getMyChats(input: $input) {
      list {
        _id
        chatType
        memberOneId
        memberTwoId
        lastMessage
        lastMessageAt
        createdAt
        updatedAt
        memberOneData {
          _id
          memberNick
          memberImage
        }
        memberTwoData {
          _id
          memberNick
          memberImage
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_GLOBAL_CHAT = gql`
  query GetGlobalChat {
    getGlobalChat {
      _id
      chatType
      createdAt
      updatedAt
    }
  }
`;

export const GET_MESSAGES = gql`
  query GetMessages($input: MessagesCursorInquiry!) {
    getMessages(input: $input) {
      list {
        _id
        chatId
        senderId
        messageType
        messageContent
        clientMessageId
        createdAt
        updatedAt
        senderData {
          _id
          memberNick
          memberImage
        }
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *         NOTICE         *
 *************************/

export const GET_NOTICES = gql`
  query GetNotices($input: NoticesInquiry!) {
    getNotices(input: $input) {
      list {
        _id
        noticeCategory
        noticeStatus
        noticeTitle
        noticeContent
        memberId
        createdAt
        updatedAt
      }
      metaCounter {
        total
      }
    }
  }
`;

/**************************
 *     TRAVEL HISTORY     *
 *************************/

export const GET_MY_TRAVEL_HISTORIES = gql`
  query GetMyTravelHistories($input: TravelHistoriesInquiry!) {
    getMyTravelHistories(input: $input) {
      list {
        _id
        memberId
        bookingId
        destinationId
        visitedAt
        createdAt
      }
      metaCounter {
        total
      }
    }
  }
`;

export const GET_MEMBER_AGENT = gql`
  query GetMemberAgent($memberId: String!) {
    getMemberAgent(memberId: $memberId) {
      _id
      agentType
      companyName
      companyDesc
      verificationStatus
      verifiedAt
    }
  }
`;

/**************************
 *     SUPPORT TICKET     *
 *************************/

export const GET_MY_SUPPORT_TICKETS = gql`
  query GetMySupportTickets($input: SupportTicketsInquiry!) {
    getMySupportTickets(input: $input) {
      list {
        _id
        ticketCategory
        ticketStatus
        ticketSubject
        ticketMessage
        ticketAttachment
        ticketReply
        repliedAt
        createdAt
        updatedAt
      }
      metaCounter {
        total
      }
    }
  }
`;
