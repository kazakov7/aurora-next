import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useMutation, useReactiveVar } from '@apollo/client';
import { GET_VISITED } from '../../../apollo/user/query';
import { LIKE_TARGET_PROPERTY } from '../../../apollo/user/mutation';
import { userVar } from '../../../apollo/store';
import { DEFAULT_PROPERTY_IMAGE, getImageUrl } from '../../config';
import { Property } from '../../types/property/property';
import { useI18n } from '../../i18n';
import WishlistPlaceCard from './WishlistPlaceCard';
import { sweetMixinErrorAlert } from '../../sweetAlert';

const MyProfileHistory: React.FC = () => {
	const { t, tError } = useI18n();
	const user = useReactiveVar(userVar);
	const router = useRouter();
	const [updatingLikeIds, setUpdatingLikeIds] = useState<Record<string, boolean>>({});

	/** APOLLO REQUESTS **/
	const [likeTargetProperty] = useMutation(LIKE_TARGET_PROPERTY);
	const { data, loading, error, refetch } = useQuery(GET_VISITED, {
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

	const visitedProperties: Property[] = data?.getVisited?.list || [];
	const total = data?.getVisited?.metaCounter?.[0]?.total ?? visitedProperties.length;

	const handleLikeToggle = async (e: React.MouseEvent, id: string) => {
		e.stopPropagation();
		if (!user?._id) {
			sweetMixinErrorAlert(t('common.pleaseLogInFirst'));
			return;
		}
		if (updatingLikeIds[id]) return;

		setUpdatingLikeIds((prev) => ({ ...prev, [id]: true }));

		try {
			await likeTargetProperty({ variables: { propertyId: id } });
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
					<h2>{t('profile.history.title')}</h2>
					<span className="counter-pill">{t('profile.history.count', { total })}</span>
				</div>
			</div>

			{loading && !data ? (
				<div className="profile-empty-state"><div className="loading-spinner" /><p>{t('profile.history.loading')}</p></div>
			) : error ? (
				<div className="profile-empty-state"><h3>{t('profile.history.unavailable')}</h3><p>{error?.message}</p></div>
			) : visitedProperties.length > 0 ? (
				<div className="wishlist-cards-grid">
					{visitedProperties.map((item) => {
						const title = item.propertyName;
						const loc = item.propertyAddress || item.propertyCity || t('common.locationNotProvided');
						const mappedImages =
							item.propertyImages && item.propertyImages.length > 0
								? item.propertyImages.map((img: string) => getImageUrl(img))
								: [getImageUrl(DEFAULT_PROPERTY_IMAGE)];

						const isLiked = Boolean(item?.meLiked?.[0]?.myFavorite);

						return (
							<WishlistPlaceCard
								key={`property-${item._id}`}
								images={mappedImages}
								tags={[item.propertyType || 'HOTEL']}
								rating={item.propertyRating ?? 0}
								title={title}
								dateRange={item.propertyType || t('common.hotelBadge')}
								hostType={loc}
								description={item.propertyDesc || t('profile.wishlist.noDescriptionProvided')}
								pricePerNight={item.pricePerNight || 0}
								currency={item.currency || 'USD'}
								priceUnit={t('common.perNight')}
								isLiked={isLiked}
								onLikeToggle={(e) => handleLikeToggle(e, item._id)}
								onClick={() => router.push(`/property/detail?id=${item._id}`)}
							/>
						);
					})}
				</div>
			) : (
				<div className="profile-empty-state">
					<div className="empty-icon">
						<span className="material-symbols-outlined">hotel</span>
					</div>
					<h3>{t('profile.history.emptyTitle')}</h3>
					<p>{t('profile.history.emptyText')}</p>
				</div>
			)}
		</div>
	);
};

export default MyProfileHistory;
