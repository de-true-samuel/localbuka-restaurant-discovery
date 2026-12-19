import type { ImageSourcePropType } from 'react-native';

const DEFAULT_IMAGE: ImageSourcePropType = require('../../assets/default.png');

const ASSET_IMAGE_MAP: Record<string, ImageSourcePropType> = {
  'asset://nigerian': require('../../assets/nigerian.png'),
  'asset://suya-and-grill': require('../../assets/suya-and-grill.png'),
  'asset://swallow': require('../../assets/swallow.png'),
  'asset://pepper-soup': require('../../assets/pepper-soup.png'),
  'asset://jollof': require('../../assets/jollof.png'),
  'asset://continental': require('../../assets/continental.png'),
  'asset://desserts': require('../../assets/desserts.png'),
  'asset://default': DEFAULT_IMAGE,
};

export function getDefaultRestaurantImage(): ImageSourcePropType {
  return DEFAULT_IMAGE;
}

export function resolveRestaurantImage(imageUrl: string | null | undefined): ImageSourcePropType {
  if (!imageUrl) {
    return DEFAULT_IMAGE;
  }
  const key = imageUrl.trim().toLowerCase();
  if (key in ASSET_IMAGE_MAP) {
    return ASSET_IMAGE_MAP[key];
  }
  if (key.startsWith('https://') || key.startsWith('http://')) {
    return { uri: imageUrl.trim() };
  }
  return DEFAULT_IMAGE;
}
