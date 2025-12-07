/**
 * 楽天商品検索APIサービス
 */

export interface RakutenProduct {
  itemName: string;
  itemPrice: number;
  itemUrl: string;
  affiliateUrl: string;
  imageUrl: string;
  shopName: string;
  reviewAverage?: number;
  reviewCount?: number;
}

const RAKUTEN_APP_ID = import.meta.env.VITE_RAKUTEN_APP_ID;
const RAKUTEN_AFFILIATE_ID = import.meta.env.VITE_RAKUTEN_AFFILIATE_ID;

/**
 * 楽天商品検索APIを呼び出す
 */
export async function searchRakutenProducts(
  keyword: string,
  hits: number = 3
): Promise<RakutenProduct[]> {
  if (!RAKUTEN_APP_ID) {
    console.error('楽天アプリIDが設定されていません');
    return [];
  }

  try {
    // 楽天商品検索API
    const url = new URL('https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706');
    url.searchParams.set('applicationId', RAKUTEN_APP_ID);
    url.searchParams.set('keyword', keyword);
    url.searchParams.set('hits', hits.toString());
    url.searchParams.set('imageFlag', '1');
    url.searchParams.set('sort', 'standard'); // 標準ソート（人気順）

    // アフィリエイトIDがある場合は追加
    if (RAKUTEN_AFFILIATE_ID) {
      url.searchParams.set('affiliateId', RAKUTEN_AFFILIATE_ID);
    }

    const response = await fetch(url.toString());
    
    if (!response.ok) {
      console.error('楽天API呼び出しエラー:', response.status, response.statusText);
      return [];
    }

    const data = await response.json();

    if (!data.Items || data.Items.length === 0) {
      console.log(`商品が見つかりませんでした: ${keyword}`);
      return [];
    }

    // レスポンスを整形
    const products: RakutenProduct[] = data.Items.map((item: any) => {
      const itemData = item.Item;
      return {
        itemName: itemData.itemName,
        itemPrice: itemData.itemPrice,
        itemUrl: itemData.itemUrl,
        affiliateUrl: itemData.affiliateUrl || itemData.itemUrl,
        imageUrl: itemData.mediumImageUrls?.[0]?.imageUrl || '',
        shopName: itemData.shopName,
        reviewAverage: itemData.reviewAverage,
        reviewCount: itemData.reviewCount,
      };
    });

    return products;
  } catch (error) {
    console.error('楽天API呼び出しエラー:', error);
    return [];
  }
}

/**
 * 複数の植物について順次商品を検索
 */
export async function searchProductsForPlants(
  plantNames: string[],
  searchKeywords?: Record<string, string>
): Promise<Record<string, RakutenProduct[]>> {
  const results: Record<string, RakutenProduct[]> = {};

  for (let i = 0; i < plantNames.length; i++) {
    const plantName = plantNames[i];
    // searchKeywordがあればそれを使用、なければ「観葉植物 ${植物名}」
    const keyword = searchKeywords?.[plantName] || `観葉植物 ${plantName}`;

    try {
      const products = await searchRakutenProducts(keyword);
      results[plantName] = products;
    } catch (error) {
      console.error(`商品取得エラー (${plantName}):`, error);
      results[plantName] = [];
    }

    // レート制限対策：最後の植物以外は1秒待機
    if (i < plantNames.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}

