package com.muminbook.app.recitation;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RecitationDownloadStorageTest {
    private static final long GIB = 1024L * 1024 * 1024;

    @Test
    public void permitsLargeDownloadsWhenTheDeviceHasSpace() {
        assertEquals(11 * GIB + GIB / 2, RecitationDownloadsPlugin.downloadSpace(20 * GIB, 8 * GIB));
    }

    @Test
    public void protectsTheDeviceReserveAndRejectsOversizedReservations() {
        assertEquals(0, RecitationDownloadsPlugin.downloadSpace(GIB, GIB / 2));
        assertTrue(RecitationDownloadsPlugin.downloadSpace(GIB, GIB / 2 + 1) < 0);
        assertTrue(RecitationDownloadsPlugin.downloadSpace(0, Long.MAX_VALUE) < 0);
    }

    @Test
    public void reservesOnlyTheUnwrittenPartOfAnActiveTransfer() {
        assertEquals(40, RecitationDownloadsPlugin.remainingTransferSpace(100, 60));
        assertEquals(0, RecitationDownloadsPlugin.remainingTransferSpace(100, 110));
    }
}
