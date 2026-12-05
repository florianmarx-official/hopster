package com.hopster.arcade.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.data.PlayerState
import com.hopster.arcade.data.ShopCatalog
import com.hopster.arcade.data.ShopUpgrade
import com.hopster.arcade.ui.components.BackChip
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.ScreenTitle
import com.hopster.arcade.ui.components.TonalTile
import com.hopster.arcade.ui.theme.Moss
import com.hopster.arcade.ui.theme.Orange
import com.hopster.arcade.ui.theme.Seed
import com.hopster.arcade.ui.theme.Teal

@Composable
fun ShopScreen(
    player: PlayerState,
    note: String,
    onBack: () -> Unit,
    onBuy: (ShopUpgrade) -> Unit,
) {
    GardenScreen(
        topBar = { BackChip(onBack) },
    ) {
        Spacer(Modifier.height(52.dp))
        ScreenTitle(stringResource(R.string.shop), "${stringResource(R.string.coins)} ${player.coins}")
        GlassPanel(Modifier.fillMaxWidth()) {
            Text(
                stringResource(R.string.shop_blurb),
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurface,
            )
            if (note.isNotBlank()) {
                Text(note, color = Moss, style = MaterialTheme.typography.bodyLarge)
            }
            ShopUpgrade.entries.forEach { id ->
                val level = player.upgradeLevel(id)
                val cost = ShopCatalog.cost(id, level)
                val title = when (id) {
                    ShopUpgrade.HOP -> R.string.up_hop
                    ShopUpgrade.MOOSZUG -> R.string.up_mooszug
                    ShopUpgrade.JAR -> R.string.up_jar
                    ShopUpgrade.GUST -> R.string.up_gust
                    ShopUpgrade.WALL -> R.string.up_wall
                }
                val desc = when (id) {
                    ShopUpgrade.HOP -> R.string.up_hop_d
                    ShopUpgrade.MOOSZUG -> R.string.up_mooszug_d
                    ShopUpgrade.JAR -> R.string.up_jar_d
                    ShopUpgrade.GUST -> R.string.up_gust_d
                    ShopUpgrade.WALL -> R.string.up_wall_d
                }
                val glyph = when (id) {
                    ShopUpgrade.HOP -> Brush.linearGradient(listOf(Color(0xFFC8E08A), Moss))
                    ShopUpgrade.MOOSZUG -> Brush.linearGradient(listOf(Color(0xFF8FBF6A), Moss))
                    ShopUpgrade.JAR -> Brush.linearGradient(listOf(Seed, Teal))
                    ShopUpgrade.GUST -> Brush.linearGradient(listOf(Seed, Color(0xFF6B8F3A)))
                    ShopUpgrade.WALL -> Brush.linearGradient(listOf(Orange.copy(alpha = 0.7f), Moss))
                }
                val effect = when (id) {
                    ShopUpgrade.HOP -> "+${ShopCatalog.hopBonusPct(level)}% ${stringResource(R.string.up_hop)}"
                    ShopUpgrade.GUST -> "+${level * 11}% ${stringResource(R.string.up_gust)}"
                    ShopUpgrade.JAR -> "+${level * 11}% ${stringResource(R.string.up_jar)}"
                    ShopUpgrade.WALL -> "${1 + level} ${stringResource(R.string.up_wall)}"
                    ShopUpgrade.MOOSZUG -> "+${level * 24} ${stringResource(R.string.up_mooszug)}"
                }
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            Modifier
                                .size(48.dp)
                                .clip(RoundedCornerShape(16.dp))
                                .background(glyph),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                when (id) {
                                    ShopUpgrade.HOP -> "⏫"
                                    ShopUpgrade.MOOSZUG -> "🌀"
                                    ShopUpgrade.JAR -> "🫙"
                                    ShopUpgrade.GUST -> "🍃"
                                    ShopUpgrade.WALL -> "🌿"
                                },
                                style = MaterialTheme.typography.titleLarge,
                            )
                        }
                        Text(
                            stringResource(title),
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Text(
                        stringResource(desc),
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Text(
                        if (cost == null) {
                            "${stringResource(R.string.level)} $level/${ShopCatalog.MAX} · $effect · ${stringResource(R.string.maxed)}"
                        } else {
                            "${stringResource(R.string.level)} $level/${ShopCatalog.MAX} · $effect"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        color = Moss,
                    )
                    if (cost != null) {
                        TonalTile(
                            text = "${stringResource(R.string.buy)} · $cost",
                            onClick = { onBuy(id) },
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}
