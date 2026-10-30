import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useMutation, useReactiveVar } from '@apollo/client';
import { GET_VISITED_TOURS } from '../../../apollo/user/query';
import { LIKE_TARGET_TOUR } from '../../../apollo/user/mutation';
import { userVar } from '../../../apollo/store';
import { DEFAULT_TOUR_IMAGE, getImageUrl } from '../../config';
import { Tour } from '../../types/tour/tour';
import { useI18n } from '../../i18n';
import WishlistPlaceCard from './WishlistPlaceCard';
import { sweetMixinErrorAlert } from '../../sweetAlert';

const MyProfileVisitedTours: React.FC = () => {
	const { t, tError, formatDate } = useI18n();
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const [updatingLikeIds, setUpdatingLikeIds] = useState<Record<string, boolean>>({});

	/** APOLLO REQUESTS **/
	const [likeTargetTour] = useMutation(LIKE_TARGET_TOUR);
	const { data, loading, error, refetch } = useQuery(GET_VISITED_TOURS, {
		fetchPolicy: 'network-only',
		variables: {
			input: {
				page: 1,
				limit: 20,
			},
		},
		skip: !user?._id,
		notifyOnNetworkStatusChange: true,
	});

	const visitedTours: Tour[] = data?.getVisitedTours?.list || [];
	const total = data?.getVisitedTours?.metaCounter?.[0]?.total ?? visitedTours.length;

	const handleLikeToggle = async (e: React.MouseEvent, id: string) => {
		e.stopPropagation();
		if (!user?._id) {
			sweetMixinErrorAlert(t('common.pleaseLogInFirst'));
			return;
		}
		if (updatingLikeIds[id]) return;

		setUpdatingLikeIds((prev) => ({ ...prev, [id]: true }));

		try {
			await likeTargetTour({ variables: { tourId: id } });
			await refetch();
		} catch (err: any) {
			sweetMixinErrorAlert(tError(err, 'common.errorOccurred'));
		} finally {
			setUpdatingLikeIds((prev) => ({ ...prev, [id]: false }));
		}
	};

	return (
		<div>
			<div className="section-top-bar">
				<div className="title-group">
					<h2>{t('profile.visitedTours.title')}</h2>
					<span className="counter-pill">{t('profile.visitedTours.count', { total })}</span>
				</div>
			</div>

			{loading && !data ? (
				<div className="profile-empty-state"><div className="loading-spinner" /><p>{t('profile.visitedTours.loading')}</p></div>
			) : error ? (
				<div className="profile-empty-state"><h3>{t('profile.visitedTours.unavailable')}</h3><p>{error?.message}</p></div>
			) : visitedTours.length > 0 ? (
				<div className="wishlist-cards-grid">
					{visitedTours.map((item) => {
						const title = item.tourName;
						const loc = item.tourDestinationCity || item.tourDepartureCity || t('common.locationNotProvided');
						const mappedImages =
							item.tourImages && item.tourImages.length > 0
								? item.tourImages.map((img: string) => getImageUrl(img))
								: [getImageUrl(DEFAULT_TOUR_IMAGE)];
						const dateRange =
							item.tourStartDate && item.tourEndDate
								? `${formatDate(item.tourStartDate)} – ${formatDate(item.tourEndDate)}`
								: t('common.tourBadge');
						const isLiked = Boolean(item?.meLiked?.[0]?.myFavorite);

						return (
							<WishlistPlaceCard
								key={`tour-${item._id}`}
								images={mappedImages}
								tags={['TOUR']}
								rating={item.tourRating ?? 0}
								title={title}
								dateRange={dateRange}
								hostType={loc}
								description={item.tourDesc || t('profile.wishlist.noDescriptionProvided')}
								pricePerNight={item.tourPrice || 0}
								currency={item.tourCurrency || 'USD'}
								priceUnit={t('profile.wishlist.perPerson')}
								isLiked={isLiked}
								onLikeToggle={(e) => handleLikeToggle(e, item._id)}
								onClick={() => router.push(`/tour/detail?id=${item._id}`)}
							/>
						);
					})}
				</div>
			) : (
				<div className="profile-empty-state">
					<div className="empty-icon">
						<span className="material-symbols-outlined">explore</span>
					</div>
					<h3>{t('profile.visitedTours.emptyTitle')}</h3>
					<p>{t('profile.visitedTours.emptyText')}</p>
				</div>
			)}
		</div>
	);
};

export default MyProfileVisitedTours;
