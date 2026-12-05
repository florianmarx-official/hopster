package com.hopster.arcade.ui.screens

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.hopster.arcade.R
import com.hopster.arcade.ui.components.BackChip
import com.hopster.arcade.ui.components.GardenScreen
import com.hopster.arcade.ui.components.GlassPanel
import com.hopster.arcade.ui.components.ScreenTitle

@Composable
fun LegalScreen(kind: String, onBack: () -> Unit) {
    val context = LocalContext.current
    val en = LocalConfiguration.current.locales[0].language.startsWith("en")
    val res = when (kind) {
        "imprint" -> if (en) R.raw.impressum_en else R.raw.impressum_de
        else -> if (en) R.raw.privacy_en else R.raw.privacy_de
    }
    val text = remember(res) {
        context.resources.openRawResource(res).bufferedReader().use { it.readText() }
    }
    val title = if (kind == "imprint") R.string.imprint else R.string.privacy
    GardenScreen(
        topBar = { BackChip(onBack) },
    ) {
        Spacer(Modifier.height(52.dp))
        ScreenTitle(stringResource(title))
        GlassPanel(Modifier.fillMaxWidth()) {
            Text(text, style = MaterialTheme.typography.bodyMedium)
        }
        Spacer(Modifier.height(16.dp))
    }
}
