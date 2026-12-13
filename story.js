class StoryProgress {
    constructor() {
        this.chapter = Math.max(1, Math.min(12, Number(localStorage.getItem('cyberMazeChapter')) || 1));
        this.flags = JSON.parse(localStorage.getItem('cyberMazeFlags') || '{}');
        this.chapters = [
            ['Tín hiệu dưới lòng đất', 'Ba đêm sau khi chị Mai mất tích, chiếc radio cũ của chị tự bật. Trong tiếng nhiễu, Minh nghe rõ câu cuối: “Em đừng xuống hầm.” Bản đồ tìm được trong phòng chị lại đánh dấu một lối vào dưới trạm phát sóng bỏ hoang.', 'Tìm đường vào nơi chị Mai biến mất.'],
            ['Phòng trực', 'Cửa hầm đóng sập sau lưng Minh. Máy bộ đàm vẫn sáng dù không có điện. Một giọng nói giống hệt chị Mai hướng dẫn cậu đi sâu hơn, nhưng cuốn sổ trực ghi rằng trạm này đã bị bỏ hoang từ nhiều năm trước.', 'Tìm phòng trực và nghe lại cuộn băng đầu tiên.'],
            ['Hành lang ngập', 'Nước đen dâng đến mắt cá chân. Mỗi bước chân vọng lại hai lần, như có ai đó đi ngay phía sau. Trên tường là những vạch đánh dấu độ cao của các đợt sơ tán cũ.', 'Tìm van xả trước khi lối đi bị ngập kín.'],
            ['Khu trú ẩn', 'Những chiếc giường sắt nhỏ vẫn được xếp ngay ngắn. Tên trẻ em viết trên tường bị cào mất gần hết. Minh nhận ra nét chữ của chị Mai trong một dòng ghi chú cũ.', 'Tìm manh mối chị Mai để lại trong khu trú ẩn.'],
            ['Máy phát', 'Đèn đỏ bật lên từng chiếc một. Cỗ máy phát điện khởi động dù Minh chưa chạm vào công tắc. Tiếng động cơ che lấp tiếng bước chân đang tiến lại gần.', 'Khôi phục nguồn điện để mở cửa chống hầm.'],
            ['Kho lưu trữ', 'Các cuộn băng ghi âm những người từng trú dưới hầm. Trong một cuộn, ông ngoại Minh nhắc đến một căn phòng không có trên bản vẽ và lá cờ ông treo để mọi người biết đường về.', 'Tìm hồ sơ về căn phòng bị xóa khỏi bản đồ.'],
            ['Bức tường rạn', 'Mê cung ở đây không khớp với bản vẽ. Có những vết nứt mới trên lớp bê tông cũ, và phía sau một bức tường vang lên tiếng radio đang phát giọng chị Mai.', 'Theo dấu tiếng gọi mà không để thứ kia áp sát.'],
            ['Bản ghi lặp', 'Chiếc radio phát đi chính cuộc gọi Minh nhận được ở nhà. Lần này, trong nền có tiếng Minh trả lời — dù cậu chưa từng nói câu đó.', 'Tìm ra ai đang phát lại lời nhắn.'],
            ['Phòng cờ', 'Sau bức tường giả là một căn phòng trú ẩn nguyên vẹn. Lá cờ Việt Nam bạc màu vẫn treo trên tường. Mặt sau khung cờ có nét chữ của ông ngoại: “Đừng tin giọng nói trong máy.”', 'Khám phá căn phòng và kiểm tra mặt sau khung cờ.'],
            ['Trạm phát', 'Ăng-ten dưới lòng đất vẫn truyền tín hiệu lên mặt đất. Nhật ký cho thấy có người đã cố giữ cánh cửa đóng lại, không phải để nhốt ai bên trong mà để ngăn thứ gì phát ra ngoài.', 'Tìm người đã gửi tín hiệu và tắt máy phát.'],
            ['Người còn lại', 'Minh tìm thấy dấu vết của chị Mai, nhưng những cuộn băng kể ba phiên bản khác nhau về chuyện đã xảy ra. Cánh cửa cuối chỉ mở khi cậu chọn cuộn băng mình tin.', 'Chọn sự thật sẽ dẫn đến cánh cửa cuối.'],
            ['Lần phát cuối', 'Ở tầng sâu nhất, giọng nói trong radio cất lên lần nữa. Lần này Minh có thể đưa chị Mai ra ngoài, khóa hầm vĩnh viễn hoặc phát toàn bộ hồ sơ cho mọi người nghe.', 'Đưa ra lựa chọn cuối cùng.']
        ];
    }

    get currentChapter() {
        return this.chapters[this.chapter - 1];
    }

    record(flag) {
        this.flags[flag] = true;
        localStorage.setItem('cyberMazeFlags', JSON.stringify(this.flags));
    }

    completeChapter() {
        if (this.chapter < 12) {
            this.chapter++;
            localStorage.setItem('cyberMazeChapter', String(this.chapter));
            return { finished: false, chapter: this.chapter };
        }
        return { finished: true, endings: this.getEndings() };
    }

    getEndings() {
        const secret = [
            ['Cờ trong phòng kín', this.flags.flagRoom], ['Kẻ không nổ súng', this.flags.noKills],
            ['Không ai bị bỏ lại', this.flags.noDamage], ['Bóng tối', this.flags.noFlashlight],
            ['Người trốn cuối cùng', this.flags.usedLocker], ['Kẻ lạc đường', this.flags.secretMaze],
            ['Im lặng tuyệt đối', this.flags.noJumpscare], ['Mười hai dấu vết', this.flags.allClues],
            ['Cánh cửa thứ mười ba', this.flags.hiddenDoor]
        ];
        return [
            { name: 'Trở về', type: 'Kết chính', unlocked: true },
            { name: 'Ở lại', type: 'Kết chính', unlocked: true },
            { name: 'Sự thật', type: 'Kết chính', unlocked: true },
            ...secret.map(([name, unlocked]) => ({ name, type: 'Bí mật', unlocked: Boolean(unlocked) }))
        ];
    }

    reset() {
        localStorage.removeItem('cyberMazeChapter');
        localStorage.removeItem('cyberMazeFlags');
    }
}
