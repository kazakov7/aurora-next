import { useApolloClient } from '@apollo/client';
import { useEffect, useState } from 'react';
import { GET_PROPERTY_CITIES } from '../../apollo/user/query';
import { Property } from '../types/property/property';

interface CityPage {
	getProperties: {
		list: Pick<Property, '_id' | 'propertyCity'>[];
		metaCounter: { total: number }[];
	};
}

const PAGE_SIZE = 100;

export default function usePropertyCities(enabled = true) {
	const client = useApolloClient();
	const [cities, setCities] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(false);

	/** LIFECYCLES **/
	useEffect(() => {
		if (!enabled) return;
		let active = true;
		const loadCities = async () => {
			setLoading(true);
			setError(false);
			const names = new Set<string>();
			try {
				// The API exposes cities through paginated listings, not a distinct-city query.
				for (let page = 1; active; page++) {
					const { data } = await client.query<CityPage>({
						query: GET_PROPERTY_CITIES,
						variables: { input: { page, limit: PAGE_SIZE, sort: 'createdAt', search: {} } },
						fetchPolicy: 'no-cache',
					});
					if (!active) return;
					const { list, metaCounter } = data.getProperties;
					for (const { propertyCity } of list) {
						if (propertyCity?.trim()) names.add(propertyCity);
					}
					if (list.length < PAGE_SIZE || page * PAGE_SIZE >= (metaCounter[0]?.total ?? 0)) break;
				}
				if (active) setCities(Array.from(names).sort((a, b) => a.localeCompare(b)));
			} catch {
				if (active) setError(true);
			} finally {
				if (active) setLoading(false);
			}
		};
		void loadCities();
		return () => { active = false; };
	}, [client, enabled]);

	return { cities, loading, error };
}
