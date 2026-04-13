import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET() {
  try {
    const client = getSupabaseClient();

    // 查询每个用户的最高分记录，按分数降序排列，取前20名
    // 使用 SQL 直接查询，因为 Supabase SDK 不支持复杂的 GROUP BY
    const { data, error } = await client.rpc('get_top_scores', { limit_count: 20 });

    if (error) {
      // 如果 RPC 不存在，尝试使用 SQL 直接查询
      console.log('RPC error, falling back to direct query:', error.message);
      
      // 直接查询并按用户分组，取每个用户的最高分
      const { data: allRecords, error: queryError } = await client
        .from('game_records')
        .select('id, user_id, scenario, final_score, result, played_at, users(username)')
        .order('final_score', { ascending: false });

      if (queryError) {
        throw new Error(`查询排行榜失败: ${queryError.message}`);
      }

      // 按用户分组，取每个用户的最高分
      const userBestScores = new Map<number, any>();
      for (const record of allRecords || []) {
        const userId = record.user_id;
        if (!userBestScores.has(userId) || record.final_score > userBestScores.get(userId).final_score) {
          userBestScores.set(userId, record);
        }
      }

      // 转换为数组并按分数降序排列，取前20名
      const ranking = Array.from(userBestScores.values())
        .sort((a, b) => b.final_score - a.final_score)
        .slice(0, 20)
        .map((record, index) => ({
          rank: index + 1,
          userId: record.user_id,
          username: (record as any).users?.username || '匿名用户',
          scenario: record.scenario,
          finalScore: record.final_score,
          result: record.result,
          playedAt: record.played_at,
        }));

      return NextResponse.json({
        success: true,
        ranking,
      });
    }

    // 处理 RPC 返回的数据
    const ranking = (data || []).map((item: any, index: number) => ({
      rank: index + 1,
      userId: item.user_id,
      username: item.username,
      scenario: item.scenario,
      finalScore: item.final_score,
      result: item.result,
      playedAt: item.played_at,
    }));

    return NextResponse.json({
      success: true,
      ranking,
    });
  } catch (error) {
    console.error('获取排行榜错误:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取排行榜失败' },
      { status: 500 }
    );
  }
}
