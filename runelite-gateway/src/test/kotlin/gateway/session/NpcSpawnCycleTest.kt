package gateway.session

import gateway.cache.NpcTypes
import gateway.cache.ObjTypes
import gateway.down.NpcSync
import gateway.headless.TestCache
import io.netty.buffer.PooledByteBufAllocator
import io.netty.buffer.Unpooled
import net.rsprot.compression.HuffmanCodec
import net.rsprot.compression.provider.DefaultHuffmanCodecProvider
import net.rsprot.protocol.game.outgoing.info.npcinfo.NpcAvatar
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

/**
 * Live gives every NPC the map clock of the tick it spawned as its spawn cycle, on the add and on
 * each in-view teleport's re-add (local 1003147: Blast Furnace ores, 2924-2933). rsprot writes it
 * whenever the avatar's is non-zero; without it RuneLite drew a belt ore higher once it moved (issue 7629).
 */
class NpcSpawnCycleTest {
    private var clock = 0

    private val world = EntityWorld(PooledByteBufAllocator.DEFAULT,
        DefaultHuffmanCodecProvider(HuffmanCodec.create(Unpooled.wrappedBuffer(TestCache.huffman))))
    private val mirror = EntityMirror(world, ObjTypes(TestCache.cache), NpcTypes(TestCache.cache),
        world.allocPlayer(OBSERVER), OBSERVER, {}, { clock })

    private fun frame(vararg changes: NpcSync.Change) = NpcSync.Frame(changes.toList(), emptyMap())

    private fun ore(z: Int) = NpcSync.Npc(ORE, GOLD_ORE, BELT_X, z, 0)

    private fun spawnCycle(): Int {
        @Suppress("UNCHECKED_CAST")
        val npcs = EntityMirror::class.java.getDeclaredField("npcs").apply { isAccessible = true }
            .get(mirror) as Map<Int, NpcAvatar>
        val details = NpcAvatar::class.java.getDeclaredField("details").apply { isAccessible = true }
            .get(npcs.getValue(ORE))
        return details.javaClass.getMethod("getSpawnCycle").invoke(details) as Int
    }

    @Test
    fun `an npc is added with the map clock of its tick`() {
        clock = 777_421
        mirror.applyNpcs(frame(NpcSync.Change.Added(ORE, ore(4966), 0, true)), 0)
        assertEquals(777_421, spawnCycle())
    }

    @Test
    fun `an in-view teleport keeps the spawn cycle of the add`() {
        clock = 777_421
        mirror.applyNpcs(frame(NpcSync.Change.Added(ORE, ore(4966), 0, true)), 0)
        // tsps sends a belt step as a remove and re-add without the jump flag, a tick later.
        clock = 777_422
        mirror.applyNpcs(frame(NpcSync.Change.Removed(ORE), NpcSync.Change.Added(ORE, ore(4965), 0, false)), 0)
        assertEquals(777_421, spawnCycle())
    }

    @Test
    fun `no map clock yet sends no spawn cycle`() {
        mirror.applyNpcs(frame(NpcSync.Change.Added(ORE, ore(4966), 0, true)), 0)
        assertEquals(0, spawnCycle())
    }

    private companion object {
        const val OBSERVER = 1
        const val ORE = 10
        const val GOLD_ORE = 2931
        const val BELT_X = 1942
    }
}
