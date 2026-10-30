import React, { useState } from 'react';
import Link from 'next/link';
import { ApolloError, useMutation, useReactiveVar } from '@apollo/client';
import FollowButton from '../../common/FollowButton';
import LoadingSpinner from '../../common/LoadingSpinner';
import { Member } from '../../../types/member/member';
import { DEFAULT_USER_AVATAR, getImageUrl } from '../../../config';
import { SUBSCRIBE, UNSUBSCRIBE } from '../../../../apollo/user/mutation';
import { userVar } from '../../../../apollo/store';
import { sweetMixinErrorAlert } from '../../../sweetAlert';
import { useI18n } from '../../../i18n';

interface DestinationTravelersProps {
	destinationName: string;
	travelers: Member[];
	loading?: boolean;
	error?: ApolloError;
	onRefetch: () => Promise<unknown>;
}

const DestinationTravelers = ({
	destinationName,
	travelers,
	loading,
	error,
	onRefetch,
}: DestinationTravelersProps) => {
	const { t, tError } = useI18n();
	const user = useReactiveVar(userVar);
	const [subscribe] = useMutation(SUBSCRIBE);
	const [unsubscribe] = useMutation(UNSUBSCRIBE);
	const [pending, setPending] = useState<Record<string, boolean>>({});

	const follow = async (member: Member, following: boolean) => {
		if (!user._id) return sweetMixinErrorAlert(t('errors.notAuthenticated'));
		try {
			setPending((current) => ({ ...current, [member._id]: true }));
			if (following) {
				await unsubscribe({ variables: { input: member._id } });
			} else {
				await subscribe({ variables: { input: member._id } });
			}
			await onRefetch();
		} catch (error) {
			sweetMixinErrorAlert(tError(error, 'common.followUpdateFailed'));
		} finally {
			setPending((current) => ({ ...current, [member._id]: false }));
		}
	};

	if (!loading && !error && travelers.length === 0) return null;

	return (
		<section className="destination-travelers-section" id="travelers">
			<div className="section-header-box">
				<span className="section-eyebrow">COMMUNITY SPOTLIGHT</span>
				<h2 className="travelers-heading">
					{t('destinations.travelers.title', { destinationName })}
				</h2>
				<p className="travelers-subheading">
					{t('destinations.travelers.subtitle')}
				</p>
			</div>

			<div className="travelers-cards-grid">
				{loading ? (
					<div
						style={{
							gridColumn: '1 / -1',
							padding: '36px 0',
							display: 'flex',
							justifyContent: 'center',
						}}
					>
						<LoadingSpinner size="md" label={t('destinations.travelers.loading')} />
					</div>
				) : null}

				{!loading && error ? (
					<p className="section-error-state">{t('destinations.travelers.unavailable')}</p>
				) : null}

				{travelers.map((traveler) => {
					const following = Boolean(traveler.meFollowed?.[0]?.myFollowing);
					const isSelf = traveler._id === user._id;

					return (
						<article key={traveler._id} className="traveler-card-item">
							<div className="traveler-avatar-wrapper">
								<img
									src={getImageUrl(traveler.memberImage, DEFAULT_USER_AVATAR)}
									alt={traveler.memberFullName || traveler.memberNick}
									className="traveler-avatar"
								/>
								<span className="avatar-online-dot" />
							</div>

							<div className="traveler-meta-info">
								<h3 className="traveler-name">
									<Link href={isSelf ? '/mypage' : `/member?memberId=${traveler._id}`}>
										{traveler.memberFullName || traveler.memberNick}
									</Link>
								</h3>
								<span className="traveler-handle">@{traveler.memberNick}</span>
							</div>

							{traveler.memberDesc && (
								<p className="traveler-bio">{traveler.memberDesc}</p>
							)}

							<div className="journeys-badge-pill">
								<span className="material-symbols-outlined icon-plane">flight_takeoff</span>
								<span>
									{t('destinations.travelers.journeys', {
										memberTours: traveler.memberTours ?? 0,
									})}
								</span>
							</div>

							<div className="card-actions-row">
								<Link
									href={isSelf ? '/mypage' : `/member?memberId=${traveler._id}`}
									className="profile-link"
								>
									{t('common.viewProfile')}
								</Link>

								{!isSelf && (
									<FollowButton
										isFollowing={following}
										isLoading={Boolean(pending[traveler._id])}
										onClick={() => void follow(traveler, following)}
										size="sm"
									/>
								)}
							</div>
						</article>
					);
				})}
			</div>
		</section>
	);
};

export default DestinationTravelers;
