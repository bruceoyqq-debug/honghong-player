import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const { userId, scenario, finalScore, result } = await request.json();

    // 验证输入
    if (!userId || !scenario || finalScore === undefined || !result) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    // 验证结果类型
    if (!['success', 'failed'].includes(result)) {
      return NextResponse.json(
        { error: '无效的游戏结果' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 插入游戏记录
    const { data: record, error: insertError } = await client
      .from('game_records')
      .insert({
        user_id: userId,
        scenario,
        final_score: finalScore,
        result,
      })
      .select('id, scenario, final_score, result, played_at')
      .single();

    if (insertError) {
      throw new Error(`保存游戏记录失败: ${insertError.message}`);
    }

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error) {
    console.error('保存游戏记录错误:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '保存游戏记录失败' },
      { status: 500 }
    );
  }
}

// 获取用户游戏记录列表
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: '缺少用户ID' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 查询用户的游戏记录
    const { data: records, error: queryError } = await client
      .from('game_records')
      .select('id, scenario, final_score, result, played_at')
      .eq('user_id', parseInt(userId))
      .order('played_at', { ascending: false });

    if (queryError) {
      throw new Error(`查询游戏记录失败: ${queryError.message}`);
    }

    return NextResponse.json({
      success: true,
      records: records || [],
    });
  } catch (error) {
    console.error('查询游戏记录错误:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '查询游戏记录失败' },
      { status: 500 }
    );
  }
}
